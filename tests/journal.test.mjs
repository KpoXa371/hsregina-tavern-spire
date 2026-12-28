import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {act,available,createRun,score} from '../docs/js/engine.mjs'
import {runLoadout,readLoadout,record,summary,migrateWardrobe,journalEntries,journalOutcome} from '../docs/js/records.mjs'
import {look,styles} from '../docs/js/season.mjs'
import {journalCard} from '../docs/js/share.mjs'
import {icon} from '../docs/js/art.mjs'

const run=(id,hero='keeper')=>createRun({hero,seed:'journal-'+id,runId:String(id),date:'2026-12-27'})
const rewardIds=['armada','drake','hotStreak']
const profile=()=>({achievements:[],best:0,runs:0,wins:0,unlocks:[],cards:[]})

test('Учитывается противник, нанёсший смертельный удар в отряде, а также прямой урон и сдача',()=>{
 for(const cause of ['rat','bleed','surrender']){
  const s=run(cause)
  act(s,{type:'node',id:available(s)[0].id})
  s.hp=1;s.relics=[]
  Object.assign(s.battle,{hand:[],block:0,status:cause==='bleed'?{bleed:1}:{},
   enemies:['barrel','rat','goblin'].map(id=>({id,hp:100,maxHp:100,scale:1,step:0,phase:1,status:{},block:0}))})
  act(s,{type:cause==='surrender'?'surrender':'end'})
  assert.equal(s.phase,'result')
  assert.equal(s.foe,cause)
  assert.match(journalOutcome({win:false,foe:s.foe}),/крыса|Кровотечение|досрочно/)
 }
})

test('Достижения капитана, дракона и трёх побед открываются один раз, включая старые профили',()=>{
 const p=profile()
 for(const [index,hero] of ['pirate','dragon','keeper','dragon'].entries()){
  const s=Object.assign(run(index,hero),{won:true})
  const earned=record(p,s,4500).filter(k=>rewardIds.includes(k))
  assert.deepEqual(earned,rewardIds.slice(index,index+1))
 }
 const old={...profile(),unlocks:['pirate','dragon'],streak:0,bestStreak:3,back:'armada',title:'drake'}
 migrateWardrobe(old)
 migrateWardrobe(old)
 assert.deepEqual(old.achievements,rewardIds)
 assert.equal(look(old,'back'),'armada')
 assert.equal(look(old,'title'),'drake')
 assert.deepEqual(rewardIds.map(id=>styles[id][1]),['Гроза семи морей','Дыхание Гнезда','На кураже'])
 assert.equal(new Set([...rewardIds,'star'].map(id=>icon(styles[id]?.[2]||id))).size,4)
 assert.deepEqual(migrateWardrobe({...profile(),bestStreak:2}).achievements,[])
})

test('Первая победа Вождя открывает рубашку и титул. Снимок для PNG не хранит усиления боя',()=>{
 const p=profile(),s=run('surf','murloc')
 assert.equal(record(p,s,0).includes('surf'),false)
 s.won=true
 assert.equal(record(p,s,4500).includes('surf'),true)
 assert.equal(record(p,s,4500).includes('surf'),false)
 assert.equal(p.heroAscension.murloc,1)
 assert.equal(look({...p,title:'surf'},'title'),'surf')
 assert.equal(styles.surf[1],'Голос Прибоя')
 assert(![...rewardIds,'star'].some(key=>icon(key)===icon(styles.surf[2])))
 const snapshot=runLoadout({...s,deck:s.deck.map(c=>({...c,handBuff:12}))},'surf')
 const [entry]=journalEntries([{hero:s.hero,loadout:snapshot,floor:45,score:4500,win:true}])
 const postcard=journalCard(entry)
 assert.equal(entry.loadout.title,'surf')
 assert.equal(postcard.hero,'murloc')
 assert.deepEqual(postcard.relics,['conch'])
 assert(postcard.deck.length&&postcard.deck.every(c=>!Object.hasOwn(c,'handBuff')))
})

test('Сборка сохраняет известный титул в заявке и отбрасывает неизвестный тег из сети',()=>{
 const s=run('title','pirate')
 const snapshot=runLoadout(s,'armada')
 assert.equal(snapshot.title,'armada')
 assert.deepEqual(summary(s,500,'armada').loadout,snapshot)
 assert.deepEqual(readLoadout(snapshot,s.hero),snapshot)
 const sql=readFileSync(new URL('../supabase/schema.sql',import.meta.url),'utf8')
 const check=sql.split("snapshot ? 'title'")[1].split('then')[0]
 for(const id of Object.keys(styles))assert(check.includes("'"+id+"'"),id)
 assert.match(sql,/create index if not exists daily_spire_player on public\.daily_leaderboard\(player_id,/i)
 for(const title of [undefined,null,'__proto__','drake<script>',['armada'],'future']){
   const item=readLoadout({...snapshot,title},s.hero)
   assert(!Object.hasOwn(item,'title'))
   assert.deepEqual(item.cards,snapshot.cards)
 }
})

test('Журнал берёт 15 последних походов в порядке финиша. PNG использует старые очки, размер колоды и серию',async t=>{
 const key='spire.game.v2.guest',events={addEventListener(){}}
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
 for(const [k,value] of Object.entries({window:events,document:events,localStorage:storage})){
  const prev=Object.getOwnPropertyDescriptor(globalThis,k)
  Object.defineProperty(globalThis,k,{configurable:true,value})
  t.after(()=>{if(prev)Object.defineProperty(globalThis,k,prev);else delete globalThis[k]})
 }
 const client=await import('../docs/js/client.mjs?journal')
 client.board.canSubmit=false
 await client.restore(msg=>assert.fail(msg),()=>{})
 for(let n=0;n<17;n++){
  const s=run(n,n%2?'pirate':'dragon')
  Object.assign(s,{phase:'result',won:n!==16,trueEnding:n===15,act:n===15?4:3,totalFloor:n===15?46:45,foe:n===16?'goblin':null})
  if(n===15)client.account.profile.title='hotStreak'
  client.save(s)
  client.save(s)
  assert.equal(client.account.history[0].score,score(s))
 }
 client.account.profile.title='classic'
 const saved=JSON.parse(storage.getItem(key))
 assert.equal(saved.epoch,'v5.3-clean')
 assert.equal(saved.history.length,17)
 for(const old of saved.history.slice(15)){
  assert(!Object.hasOwn(old,'streak')&&!Object.hasOwn(old,'foe'))
  assert(old.loadout.cards.length)
 }
 const items=journalEntries(saved.history)
 assert.equal(items.length,15)
 assert.equal(items.at(-1).runId,'2')
 assert.equal(items[0].foe,'goblin')
 assert.equal(items[0].streak,0)
 assert.equal(items[1].loadout.title,'hotStreak')
 for(const item of items){
  for(const field of ['battle','deck','seed','stats','history','log','map','playerKey'])assert(!Object.hasOwn(item,field))
  assert(Buffer.byteLength(JSON.stringify(item))<2048)
 }
 const card=journalCard({...items[1],score:19553})
 assert.equal(card.score,19553)
 assert.equal(card.streak,16)
 assert.equal(card.act,4)
 assert(card.trueEnding&&card.won)
 assert.equal(card.deckSize,items[1].loadout.deckSize)
 assert.deepEqual(card.deck,items[1].loadout.cards)
 assert.deepEqual(card.relics,items[1].loadout.relics)
 assert.deepEqual(journalCard({...items[1],loadout:null}).deck,[])
})
