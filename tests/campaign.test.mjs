import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,createHash} from 'node:crypto'
import {createRun,act,score,HEROES} from '../docs/js/engine.mjs'
import {remote,summary,moscowDay,daily,record,localTop} from '../docs/js/records.mjs'
import {track,storyState,invite,followUp,script,chapters,allChapters,fireside,chooseStory,perkLabel} from '../docs/js/story.mjs'
import {secretSeeds} from './secret-seeds.mjs'
import {decideSecret} from './simulate_balance.mjs'

test('Режим без настроек Supabase не отправляет результаты',()=>{
 const api=remote({url:'',key:'',verify:false},null,()=>assert.fail('Запрос в локальном режиме'))
 assert.equal(api.ready,false); assert.equal(api.canSubmit,false)
})
test('Игровой день по Москве и герой совпадают с SHA256 даты',async()=>{
 assert.equal(moscowDay(Date.parse('2026-01-31T20:59:59Z')),'2026-01-31')
 assert.equal(moscowDay(Date.parse('2026-01-31T21:00:00Z')),'2026-02-01')
 for(let n=0;n<40;n++){
  const date=moscowDay(Date.now()+n*86400000)
  const d=await daily(date)
  const hash=createHash('sha256').update(date).digest()
  assert.equal(d.dailySeed,hash.toString('hex'))
  assert.equal(d.dailyHero,Object.keys(HEROES)[hash.readUInt32BE(0)%Object.keys(HEROES).length])
 }
})
test('Упорядочение локальной истории и отбор по дням',()=>{
 const history=[['2026-12-19',99,'daily'],['2026-12-25',41,'daily'],['2026-12-26',83,'normal'],['2026-12-26',57,'daily']].map(([date,score,mode])=>({date,score,mode}))
 for(const [period,expected] of [['day',[57]],['week',[83,57,41]],['all',[99,83,57,41]]]){
  assert.deepEqual(localTop(history,period,'2026-12-26').items.map(i=>i.score),expected)
 }
})
test('Обычная RPC, проверенная Edge и защита от передачи initData третьей стороне',async()=>{
 const set={url:'https://example.supabase.co',key:'sb_publishable_'+randomBytes(16).toString('hex'),verify:false}
 const player=randomBytes(32).toString('hex'),initData=randomBytes(32).toString('hex')
 const calls=[]
 const fake=async(path,opt)=>{
  const body=JSON.parse(opt.body);calls.push({path,body})
  assert.equal(opt.method,'POST')
  assert.equal(opt.headers.apikey,set.key)
  assert.equal(opt.redirect,'error')
  return Response.json(body.p_run?{ok:true,score:body.p_run.score}:{date:'2026-12-26',items:[{name:'Тест',hero:'keeper',win:true,floor:46,score:5370,crown:true}]})
 }
 for(const verify of [false,true]){
  const api=remote({...set,verify},initData,fake)
  assert.equal((await api.top(player,'day')).items[0].crown,true)
  await api.submit(player,{score:125})
  const [get,post]=calls.splice(0,2)
  assert.equal(get.body.p_period,'day')
  assert.equal(post.path,set.url+(verify?'/functions/v1/verify-telegram-score':'/rest/v1/rpc/submit_run_score'))
  assert.equal(post.body.initData,verify?initData:undefined)
  assert.equal(post.body.p_player_key,verify?undefined:player)
 }
 const forbidden=remote({...set,verify:true,url:'https://example.test'},initData,fake)
 await assert.rejects(forbidden.top(player,'day'))
 const empty=remote({...set,verify:true},null,fake)
 assert(!empty.canSubmit)
 await assert.rejects(empty.submit(player,{}))
 assert.equal(calls.length,0)
 const busy=remote(set,null,async()=>Response.json({code:'PT429'},{status:429}))
 await assert.rejects(busy.submit(player,{}),e=>e.status===429)
})
test('Все главы, реплики героев, варианты и четыре слайда пролога доступны для повторного просмотра',()=>{
 assert.equal(script('prologue','keeper').length,4)
 for(const key of Object.keys(chapters)){
  const lines=new Set()
  for(const hero of Object.keys(HEROES)){
   const slides=script(key,hero)
   assert(slides.length>=3&&slides.length<=5,key)
   assert.equal(new Set(slides.map(v=>v.shot)).size,slides.length)
   const all=slides.flatMap(v=>v.lines)
   if(key!=='prologue'){
    const speech=all.filter(l=>l.who==='hero').map(l=>l.text).join()
    assert(speech,key)
    lines.add(speech)
   }
   assert(new Set(all.filter(l=>l.who==='mascot').map(l=>l.pose)).size>=2,key)
   for(const scene of slides){
    assert(scene.lines.every(l=>typeof l.text==='string'&&l.text.length>15),key)
    assert.equal(scene.options.length,scene.outcomes.length)
    if(scene.options.length)assert.equal(scene,slides.at(-1))
   }
   if(key.startsWith('before')||key.startsWith('after')){
    assert.equal(all[0].who,'boss')
    assert.equal(slides[0].lines.length,2)
    if(key.startsWith('before')){
     const open=i=>script(key,hero,i)[0].lines[0].text
     assert.equal(new Set([open(0),open(1),open(null)]).size,3,key)
    }
   }
  }
  if(key!=='prologue')assert.equal(lines.size,Object.keys(HEROES).length)
 }
 const s=storyState()
 invite(s,'enter1','keeper')
 assert(s.current)
 s.current=null
 invite(s,'enter1','keeper')
 assert.equal(s.current,null)
 invite(s,'enter1','chrono')
 assert(s.current)
 s.auto=false;s.current=null
 invite(s,'enter1','keeper')
 assert(s.current)
})
test('Сюжетные переходы и победы всеми героями. Корона остаётся после поражения',()=>{
 const tale=storyState()
 invite(tale,'prologue','keeper');tale.current=null
 const profile={runs:0,wins:0,best:0,ascension:0,unlocks:[],cards:[],achievements:[]}
 for(const [hero,id] of Object.entries(secretSeeds)){
  const run=createRun({runId:randomBytes(16).toString('hex'),hero,mode:'normal',date:moscowDay(),seed:createHash('sha256').update('tavern-test-'+id).digest('hex')})
  run.startedAt=Date.now()-400000
  track(tale,run,null)
  for(let n=0;run.phase!=='result';n++){
   assert(n<6000)
   tale.current=null
   const prev={act:run.act,phase:run.phase,bosses:run.stats.bosses}
   const action=decideSecret(run)
   act(run,action);track(tale,run,prev,action)
   if(tale.current?.key.startsWith('after')){tale.current=null;followUp(tale,run)}
  }
  assert(run.trueEnding)
  assert.deepEqual(new Set(run.shards),new Set(['shop','elite','rest']))
  assert.equal(tale.current.key,'secret')
  assert(tale.seen.includes('enter4-'+hero))
  const payload=summary(run,score(run))
  assert.equal(payload.totalFloor,46);assert.equal(payload.trueEnding,true)
  assert(!('deck' in payload)&&!('battle' in payload))
  record(profile,run,score(run))
  run.trueEnding=run.won=false
  record(profile,run,0)
  assert(profile.achievements.includes('trueEnd'))
 }
 assert(profile.achievements.includes('trio'))
 assert(tale.bosses.length>=4&&tale.bosses.includes('archon'))
 assert.equal(profile.wins,Object.keys(HEROES).length)
 assert.equal(tale.seen.length,1+16*Object.keys(HEROES).length)
 assert(tale.seen.every(id=>allChapters.includes(id)))
})


test('У каждой карты, реликвии и каждого босса своя запись в Кодексе',async()=>{
 const {CARDS,RELICS,ENEMIES}=await import('../docs/js/content.mjs')
 const {cardLore,relicLore,bossLore}=await import('../docs/js/lore.mjs')
 const bosses=Object.values(ENEMIES).filter(e=>e.type==='boss').map(e=>e.id)
 const texts=new Set()
 for(const [keys,notes] of [[Object.keys(CARDS),cardLore],[Object.keys(RELICS),relicLore],[bosses,bossLore]]){
  assert.deepEqual(Object.keys(notes).sort(),keys.sort())
  for(const key of keys){
   const text=notes[key]
   assert.equal(typeof text,'string')
   assert(text.trim().length>15,key)
   assert(!texts.has(text),key)
   texts.add(text)
  }
 }
 assert.equal(texts.size,Object.keys(CARDS).length+Object.keys(RELICS).length+bosses.length)
})

function dialogue(mode='normal',part=1,hero='keeper'){
 const tale=storyState(),run=createRun({mode,hero,seed:'d'.repeat(64),date:'2026-12-26'})
 run.act=part
 const key='enter'+part
 invite(tale,key,hero,run)
 return {tale,run,key}
}
test('Восемь сюжетных бонусов выдаются после выбора единожды. Перезапуск игры не повторяет выдачу',()=>{
 for(const part of [1,2,3,4])for(const index of [0,1]){
  const {tale,run,key}=dialogue('normal',part)
  const prior=structuredClone(run)
  assert(!chooseStory(tale,run,index))
  assert.deepEqual(run,prior)
  tale.current.page=2
  const label=perkLabel(run,key,index)
  assert(label)
  assert(chooseStory(tale,run,index))
  assert.equal(tale.current.prize,label)
  assert.equal(tale.choices[key+'-keeper'],index)
  if(part===1&&index===0)assert.equal(run.gold,prior.gold+20)
  if(part===1&&index===1)assert.equal(run.maxHp,prior.maxHp+4)
  if(part===2&&index===0){
   assert.equal(label,'+30 монет · +6 к макс. ХП')
   assert.equal(run.gold,prior.gold+30)
   assert.equal(run.stats.goldEarned,prior.stats.goldEarned+30)
   assert.equal(run.maxHp,prior.maxHp+6)
   assert.equal(run.hp,prior.hp+6)
   assert.deepEqual(run.deck,prior.deck)
  }
  if(part===2&&index===1){
   assert.equal(run.gold,prior.gold)
   assert.equal(run.hp,prior.hp)
   assert.equal(run.maxHp,prior.maxHp)
   assert.deepEqual(run.deck.at(-1),{id:'sprint',gold:false})
   assert(tale.cards.includes('sprint'))
  }
  if(part===3&&index===0)assert.equal(run.gold,prior.gold+28)
  if(part===3&&index===1)assert.equal(run.potions.at(-1),'recovery')
  if(part===4&&index===0)assert.equal(run.maxHp,prior.maxHp+4)
  if(part===4&&index===1)assert.equal(run.potions.at(-1),'mana')
  assert.equal(run.hp-prior.hp,run.maxHp-prior.maxHp)
  assert.equal(run.gold-prior.gold,run.stats.goldEarned)
  const paid=structuredClone(run)
  const restored=JSON.parse(JSON.stringify(tale))
  assert(!chooseStory(restored,run,1-index))
  restored.current.reply=null
  assert(!chooseStory(restored,run,index))
  assert.deepEqual(run,paid)
 }
 const {tale,run,key}=dialogue('normal',3)
 tale.current.page=2
 run.potions=['mana','divine','purity']
 assert.match(perkLabel(run,key,1),/пояс полон/)
 const hp=run.hp
 chooseStory(tale,run,1)
 assert.equal(run.hp,hp+4)
 assert.deepEqual(run.potions,['mana','divine','purity'])
})
test('Автопропуск помнит выбор, диалог босса и героя без повторного получения награды',()=>{
 const {run,tale,key}=dialogue('normal',1,'mech')
 tale.current.page=2
 chooseStory(tale,run,1)
 const other=dialogue('normal',1,'mech').run
 const {maxHp}=other
 tale.current=null
 track(tale,other,null)
 assert.equal(tale.current,null)
 assert.equal(other.storyChoices.enter1,1)
 assert.equal(other.maxHp,maxHp)
 const boss='before1_corsair'
 invite(tale,boss,'mech',other)
 const pick=tale.openings[boss+'-mech']
 assert.equal(pick,1)
 assert.notEqual(script(boss,'mech',pick)[0].lines[0].text,script(boss,'mech',0)[0].lines[0].text)
 assert.equal(tale.choices[key+'-mech'],1)
 tale.current=null
 invite(tale,'enter1','keeper')
 assert(tale.current)
})
test('В забеге дня обе ветви каждой главы равны по боевому состоянию и экономике',()=>{
 for(const part of [1,2,3,4])for(const index of [0,1]){
  const {tale,run,key}=dialogue('daily',part)
  tale.current.page=2
  const snapshot=structuredClone(run)
  assert.equal(perkLabel(run,key,index),'')
  assert(chooseStory(tale,run,index))
  const {storyChoices,...other}=run
  assert.equal(storyChoices[key],index)
  assert.deepEqual(other,snapshot)
  assert(!tale.current.prize)
 }
})
test('Семьдесят две разные беседы у огня и защита финала до победы над вторым боссом на XV',()=>{
 const talks=new Set()
 for(const hero of Object.keys(HEROES))for(const part of [1,2,3]){
  for(const floor of [3,4,5]){
   const [m,h]=fireside(hero,part,floor)
   assert(m.length>12&&h.length>35,h)
   talks.add(h)
  }
 }
 assert.equal(talks.size,72)
 const {tale,run}=dialogue('normal',3)
 tale.current=null;tale.encounteredBoss='oracle'
 run.floor=15;run.stats.bosses=3;run.ascension=15
 run.map=[{id:'a3f16x2',type:'boss',x:2,y:16,bossId:'lich',next:[]}]
 track(tale,run,{phase:'battle',bosses:2,act:3},{type:'play'})
 assert.equal(tale.current,null)
 assert.deepEqual(tale.bosses,['oracle'])
 run.phase='battle';run.floor=16;run.battle={enemies:[{id:'lich'}],type:'boss'}
 track(tale,run,{phase:'map',bosses:3,act:3},{type:'node'})
 assert.equal(tale.current.key,'before3')
 tale.current=null
 run.phase='result';run.won=true;run.stats.bosses=4
 track(tale,run,{phase:'battle',bosses:3,act:3},{type:'play'})
 assert.equal(tale.current.key,'after3')
 assert.deepEqual(tale.bosses,['oracle','lich'])
})

test('Стая · все реплики, развилки, Летопись и личные заметки егеря',async()=>{
 const {spiritLore,cardLore,relicLore}=await import('../docs/js/lore.mjs')
 assert.equal(script('prologue','pack')[3].title,'Восемь карт на столе')
 const lines=new Set()
 for(const key of Object.keys(chapters)){
  if(key==='prologue')continue
  const pages=script(key,'pack')
  assert(allChapters.includes(key+'-pack'))
  for(const [i,page] of pages.entries()){
   for(const line of page.lines.filter(l=>l.who==='hero')){
    assert(!lines.has(line.text)||key.includes('_'),key)
    lines.add(line.text)
    for(const other of Object.keys(HEROES).filter(h=>h!=='pack')){
     assert(!script(key,other)[i].lines.some(l=>l.text===line.text),key)
    }
   }
  }
  const final=pages.at(-1)
  if(!final.options.length)continue
  for(const [i,text] of final.outcomes.entries()){
   assert.notEqual(text,script(key,'keeper').at(-1).outcomes[i])
   const {run,tale}=dialogue('normal',final.part,'pack')
   invite(tale,key,'pack',run)
   tale.current.page=pages.length-1
   assert(chooseStory(tale,run,i),key)
   const saved=JSON.parse(JSON.stringify(tale)).choices[key+'-pack']
   assert.equal(script(key,'pack').at(-1).outcomes[saved],text)
  }
 }
 assert.equal(lines.size,86+8*3)
 assert.deepEqual(Object.keys(spiritLore).sort(),['bear','frog','phoenix','wolf'])
 assert(Object.values(spiritLore).every(text=>text.length>35))
 assert.match(spiritLore.wolf,/Уголёк/)
 assert(relicLore.soulLantern)
 for(const card of HEROES.pack.deck)assert(cardLore[card])
})
test('Стая · подарок в Цитадели не переполняет пояс на Возвышении XI',()=>{
 const {tale,run,key}=dialogue('normal',3,'pack')
 run.ascension=11
 run.potions=['mana','divine']
 tale.current.page=2
 assert.match(perkLabel(run,key,1),/пояс полон/)
 const hp=run.hp
 assert(chooseStory(tale,run,1))
 assert.equal(run.hp,hp+4)
 assert.deepEqual(run.potions,['mana','divine'])
})

