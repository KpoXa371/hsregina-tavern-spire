import test from 'node:test'
import assert from 'node:assert/strict'
import {ENEMIES} from '../docs/js/content.mjs'
import {scoreFor,arrangeBar,createMusic} from '../docs/js/music.mjs'

const encounter=({id:enemy,act,type},phase=1,seed='spire-a1f1x2')=>({place:'battle',act,type,enemy,phase,seed})
const encounters=Object.values(ENEMIES).flatMap(e=>e.second?[encounter(e),encounter(e,2)]:[encounter(e)])
const maps=[1,2,3,4].map(act=>({place:'map',act}))
const scenes=[{place:'home'},{place:'shop'},...maps,...encounters]
const song=score=>Array.from({length:8},(_,bar)=>arrangeBar(score,bar))

test('Стая · два свистка, рог и струнные слышны в каждом акте, бои сохраняют свои темы',()=>{
  const keys=new Set()
  for(const scene of scenes){
    const base=scoreFor(scene), pack=scoreFor({...scene,hero:'pack'})
    assert(!keys.has(pack.key))
    keys.add(pack.key)
    assert.notEqual(pack.key,base.key)
    if(scene.place==='home')assert.equal(pack.theme,'trail')
    else {
      assert.equal(pack.theme,base.theme)
      assert.deepEqual(pack.chords,base.chords)
      assert.equal(pack.bpm,base.bpm)
      if(base.boss){
        assert.equal(pack.lead,base.lead)
        assert.equal(pack.reply,base.reply)
      }
    }
    const phrase=song(pack)
    const voices=new Set(phrase.flat().map(n=>n.voice))
    for(const voice of ['horn','cello','pipe'])assert(voices.has(voice),pack.key)
    const whistles=phrase[0].filter(n=>n.voice==='pipe'&&n.pan>0)
    assert.equal(whistles.length,2)
    assert.equal(whistles[0].note,whistles[1].note)
    assert.equal(whistles[1].step-whistles[0].step,2)
    for(let i=0;i<32;i++)for(const n of arrangeBar(pack,i)){
      assert(Number.isInteger(n.note)&&n.note>=31&&n.note<=93,pack.key)
      assert(n.step>=0&&n.step<pack.beats&&n.length>0&&n.length<18)
      assert(n.level>0&&n.level<.17)
    }
  }
})

test('Стая · Web Audio воспроизводит полную фразу и отпускает все голоса',()=>{
  const {ctx,out,nodes,starts,stops}=audioGraph()
  ctx.startRendering=()=>{}
  ctx.length=ctx.sampleRate*20
  const music=createMusic(ctx,out)
  try{
    music.set({place:'home',hero:'pack'})
    assert(starts.length>100)
    assert.equal(starts.length,stops.length)
    assert(starts.every((t,i)=>t>=0&&t<20&&stops[i]>t))
    assert(!nodes.some(n=>n.type==='square'))
  }finally{music.stop()}
})

test('Владыка Драконов. Тема Гнезда слышна на маршруте и в бою, не заменяя тему босса',()=>{
  assert.equal(scoreFor({place:'home',hero:'dragon'}).theme,'roost')
  for(const scene of scenes.filter(s=>s.place!=='shop')){
    const score=scoreFor({...scene,hero:'dragon'}),base=scoreFor(scene)
    assert.notEqual(score.key,base.key)
    if(base.boss){
      assert.equal(score.theme,scene.enemy)
      assert.deepEqual(score.chords,base.chords)
      assert.equal(score.bpm,base.bpm)
    }
    const notes=song(score).flat()
    assert(notes.some(n=>n.voice==='cello'))
    assert(notes.some(n=>n.voice==='horn'))
    for(const n of notes){
      assert(Number.isInteger(n.note)&&n.note>=31&&n.note<=93,score.key)
      assert(n.step>=0&&n.step<score.beats&&n.length>0&&n.length<18)
    }
  }
})

test('Секвенсор воспроизводимо аранжирует каждый бой и все помещения Таверны',()=>{
  const keys=new Set(), voices=new Set()
  for(const scene of scenes){
    const score=scoreFor(scene)
    assert(!keys.has(score.key))
    keys.add(score.key)
    assert(score.bpm>=64&&score.bpm<=158)
    assert.deepEqual(scoreFor(scene),score)
    for(let i=0;i<32;i++){
      const notes=arrangeBar(score,i)
      assert(notes.length>=10)
      assert(notes.some(n=>n.voice==='bass'))
      assert(notes.some(n=>n.voice==='choir'||n.voice==='pad'))
      let last=0
      for(const {step,note,length,level,voice,pan} of notes){
        assert(last<=step&&step<score.beats)
        assert(Number.isInteger(note)&&note>=31&&note<=93)
        assert(length>0&&length<18)
        assert(level>0&&level<.17)
        assert(Math.abs(pan)<1)
        last=step
        voices.add(voice)
      }
    }
  }
  assert.deepEqual([...voices].sort(),['bass','bell','brush','choir','drum','flute','harp','keys','lute','pad','wood'])
  const home=scoreFor({place:'home'})
  const shop=scoreFor({place:'shop',act:4})
  assert.equal(home.theme,shop.theme)
  assert.notDeepEqual(song(home),song(shop))
  const worlds=maps.map(scene=>scoreFor(scene))
  assert.equal(new Set(worlds.map(s=>s.theme)).size,4)
  for(const scene of maps){
    assert.equal(scoreFor(scene).key,scoreFor({...scene,seed:'other floor'}).key)
  }
})

test('У каждого врага своя партия. В новом столкновении меняются фактура и ритм',()=>{
  const parts=new Set()
  for(const scene of encounters){
    const score=scoreFor(scene)
    const serialized=JSON.stringify(song(score))
    assert(!parts.has(serialized),score.key)
    parts.add(serialized)
    if(!score.boss){
      const varied=Array.from({length:15},(_,n)=>scoreFor({...scene,seed:'node'+n}))
      assert(new Set(varied.map(s=>s.bpm)).size>1)
      assert(new Set(varied.map(s=>s.bass.join())).size>1)
      assert(new Set(varied.map(s=>s.chords.join())).size>1)
      if(score.elite)assert.equal(score.bpm,scoreFor({...scene,type:'fight'}).bpm+15)
    }
  }
  const bosses=Object.values(ENEMIES).filter(e=>e.second)
  assert.equal(bosses.length,27)
  for(const e of bosses){
    const a=scoreFor(encounter(e)),b=scoreFor(encounter(e,2))
    assert.equal(a.theme,e.id)
    assert.equal(b.theme,a.theme)
    assert(b.bpm>a.bpm)
    assert(song(b).flat().length>song(a).flat().length)
    assert.deepEqual(a.chords,b.chords)
  }
})

// Часы управляются тестом. Проверяем реальные команды планировщика к Web Audio.
function audioGraph(){
  const nodes=[],starts=[],stops=[],targets=[]
  const ctx=new EventTarget()
  const param=()=>({
    setValueAtTime(value,t){assert(Number.isFinite(value)&&t>=0)},
    linearRampToValueAtTime(value,t){assert(Number.isFinite(value)&&t>=0)},
    exponentialRampToValueAtTime(value,t){assert(value>0&&t>=0)},
    setTargetAtTime(value,t,delay){targets.push({value,t,delay})},
    cancelScheduledValues(t){assert(t>=0)}
  })
  const node=()=>{
    const audio={
      gain:param(),pan:param(),frequency:param(),detune:param(),Q:param(),
      connect(to){assert(to);return to},disconnect(){audio.detached=true},setPeriodicWave(){},
      start(t){starts.push(t)},stop(t){stops.push(t)}
    }
    nodes.push(audio)
    return audio
  }
  Object.assign(ctx,{
    currentTime:0,state:'running',sampleRate:24000,
    createGain:node,createOscillator:node,createBufferSource:node,createStereoPanner:node,
    createBiquadFilter:node,createDelay:()=>Object.assign(node(),{delayTime:param()}),createPeriodicWave:node,
    createBuffer(channels,size){return {getChannelData:()=>new Float32Array(size)}}
  })
  return {ctx,out:node(),nodes,starts,stops,targets}
}

test('Музыка плавно приглушается на 5–6 дБ и возвращается после последнего акцента',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {ctx,out,targets}=audioGraph()
  const music=createMusic(ctx,out)
  music.duck(550)
  assert.deepEqual(targets,[])
  music.set({place:'home'})
  ctx.currentTime=1
  music.duck(550,110)
  const [silence,soft,back]=targets.slice(-3)
  assert.equal(silence.value,0)
  assert.equal(silence.t,1)
  assert.equal(soft.t,1.11)
  const db=20*Math.log10(soft.value)
  assert(db>=-6&&db<=-5)
  assert.equal(back.t,1.55)
  assert.equal(back.value,1)
  assert(back.delay>soft.delay&&soft.delay>0)
  ctx.currentTime=1.05
  music.duck(1000)
  assert.deepEqual(targets.at(-2),soft,'Фанфары не прерывают паузу перед ударом')
  assert.equal(targets.at(-1).t,2.05)
  ctx.currentTime=1.5
  music.duck(200)
  assert.equal(targets.at(-2).t,1.5)
  assert.equal(targets.at(-1).t,2.05,'Более короткий акцент не обрывает предыдущий')
  music.stop()
})

test('Перерисовка не обрывает мелодию, соседние темы плавно сменяют друг друга, скрытие ставит музыку на паузу',()=>{
  const {ctx,out,nodes,starts,stops,targets}=audioGraph()
  const music=createMusic(ctx,out)
  try{
    music.set({place:'home'})
    const initial=starts.length
    assert(initial>3)
    music.set({place:'home',act:3})
    assert.equal(starts.length,initial)
    ctx.currentTime=.5
    music.set({place:'map',act:3})
    assert.deepEqual(targets.map(e=>e.value),[1,1,0,0,1,1])
    assert(targets[2].delay>.2&&targets[4].delay>.1)
    ctx.state='suspended'
    ctx.dispatchEvent(new Event('statechange'))
    const before=starts.length
    ctx.currentTime=63
    ctx.dispatchEvent(new Event('statechange'))
    assert.equal(starts.length,before)
    ctx.state='running'
    ctx.dispatchEvent(new Event('statechange'))
    assert(starts.length>before&&starts.length-before<30)
    assert(starts.slice(before).every(t=>t>=63))
    assert(!nodes.some(n=>n.type==='square'))
    assert.equal(starts.length,stops.length)
    for(let i=0;i<starts.length;i++)assert(stops[i]>starts[i])
  }finally{music.stop()}
  const after=starts.length
  assert.equal(targets.at(-1).value,0)
  ctx.currentTime=90
  ctx.dispatchEvent(new Event('statechange'))
  assert.equal(starts.length,after)
})

test('Палубная тема, четыре карты без низких духовых и очистка источников',()=>{
 const tide=scoreFor({place:'home',hero:'pirate'})
 assert.equal(tide.theme,'tide')
 assert.notDeepEqual(song(tide),song(scoreFor({place:'home'})))
 for(const act of [1,2,3,4])for(const hero of ['pack','pirate','keeper','mech','alchemist','chrono']){
  for(const n of song(scoreFor({place:'map',act,hero})).flat()){
   assert(n.note>=(n.voice==='bass'?41:['horn','cello'].includes(n.voice)?52:49))
  }
 }
 const {ctx,out,nodes,starts}=audioGraph()
 const music=createMusic(ctx,out)
 try{
  music.set({place:'map',hero:'pack'})
  assert(nodes.some(n=>n.type==='highpass'&&n.frequency.value===130))
  assert(nodes.some(n=>n.delayTime?.value===.163))
  const sources=nodes.filter(n=>n.onended)
  assert.equal(starts.length,sources.length)
  for(const n of sources)n.onended()
  assert(sources.every(n=>n.detached))
 }finally{music.stop()}
})

test('Семь биомов сохраняют собственную тему независимо от номера акта',()=>{
 const themes=['cellar','forge','citadel','harbor','greenhouse','hearth','library'].map(biome=>{
  const map=act=>scoreFor({place:'map',act,biome})
  assert.deepEqual(song(map(1)),song(map(3)))
  return map(1).theme
 })
 assert.equal(new Set(themes).size,7)
})

test('Облегчённый синтез играет без панорамирования и эха, переключается на ходу',()=>{
 const {ctx,out,starts}=audioGraph()
 let delays=0,panners=0
 const {createDelay,createStereoPanner}=ctx
 ctx.createDelay=()=>{delays++;return createDelay()}
 ctx.createStereoPanner=()=>{panners++;return createStereoPanner()}
 const music=createMusic(ctx,out,true)
 try{
  music.set({place:'map',biome:'harbor'})
  assert(starts.length>0)
  assert.equal(delays,0)
  assert.equal(panners,0)
  music.setLight(false)
  music.set({place:'map',biome:'greenhouse'})
  assert.equal(delays,1)
  assert(panners>0)
  const before=panners
  music.setLight(true)
  music.set({place:'map',biome:'library'})
  assert.equal(panners,before)
 }finally{music.stop()}
})
