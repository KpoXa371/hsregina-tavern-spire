import test from 'node:test'
import assert from 'node:assert/strict'

// Сохраняем команды Web Audio, чтобы проверить удар и перезвон на одной шкале времени.
function audioGraph(){
 const voices=[],targets=[]
 const param=()=>({
  setValueAtTime(value){this.value=value},
  exponentialRampToValueAtTime(value,time){assert.ok(value>0&&Number.isFinite(time));this.peak??=value},
  setTargetAtTime(value,time){this.target=value;targets.push({value,time})},cancelScheduledValues(){}
 })
 const node=()=>({
  connect(to){this.output=to;return to},disconnect(){this.output=null},
  start(t,offset){this.startAt=t;this.offset=offset;voices.push(this)},stop(t){this.stopAt=t}
 })
 const ctx=Object.assign(new EventTarget(),{
  currentTime:8,sampleRate:24000,state:'running',destination:node(),
  createGain:()=>({...node(),gain:param()}),
  createOscillator:()=>({...node(),frequency:param()}),
  createBufferSource:node,createPeriodicWave:node,
  createBuffer:(channels,length)=>({getChannelData:()=>new Float32Array(length)}),
  createBiquadFilter:()=>({...node(),frequency:param(),gain:param(),Q:param()}),
  createDelay:()=>({...node(),delayTime:param()}),
  createDynamicsCompressor:()=>({...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}})
 })
 return {ctx,voices,targets}
}

async function setup(t,light=false){
 t.mock.timers.enable({apis:['setTimeout']})
 const {ctx,voices,targets}=audioGraph()
 ctx.suspend=async()=>{ctx.state='suspended'}
 ctx.resume=async()=>{ctx.state='running'}
 const window=new EventTarget(),events={}
 window.Telegram={WebApp:{onEvent(name,fn){events[name]=fn}}}
 window.AudioContext=class{constructor(){return ctx}}
 const localStorage={getItem:()=>null,setItem(){}}
 const document=new EventTarget()
 document.documentElement={hasAttribute:key=>light&&key==='data-power-saving'}
 for(const [key,value] of Object.entries({window,localStorage,document,matchMedia:()=>({matches:false})})){
  const saved=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{configurable:true,value})
  t.after(()=>saved?Object.defineProperty(globalThis,key,saved):delete globalThis[key])
 }
 const {sound,setLevel,toggleSound,pauseAudio,wake}=await import('../docs/js/fx.mjs?test='+encodeURIComponent(t.name))
 setLevel('music',0)
 setLevel('effects',50)
 function release(){
  const active=voices.splice(0)
  for(const src of active){
   const filter=src.buffer?src.output:null
   const env=filter?filter.output:src.output
   src.onended()
   assert.equal(src.output,null)
   if(filter)assert.equal(filter.output,null)
   assert.equal(env.output,null)
   assert.equal(src.onended,null)
  }
  return active
 }
 return {ctx,voices,targets,events,sound,setLevel,toggleSound,pauseAudio,wake,release}
}

test('Пауза похода сохраняет тишину при нажатиях и возврате в Telegram',async t=>{
 const {ctx,voices,events,sound,setLevel,pauseAudio,wake}=await setup(t)
 pauseAudio(true)
 assert.equal(ctx.state,'suspended')
 wake()
 sound('click')
 events.deactivated()
 events.activated()
 assert.equal(ctx.state,'suspended')
 assert.equal(voices.length,0)
 pauseAudio(false)
 assert.equal(ctx.state,'suspended','При выключенной музыке ждём первого эффекта')
 sound('click')
 assert.equal(ctx.state,'running')
 assert.ok(voices.length)
 pauseAudio(true)
 setLevel('music',50)
 window.dispatchEvent(new Event('blur'))
 pauseAudio(false)
 assert.equal(ctx.state,'suspended','В фоне снятие паузы не будит музыку')
 window.dispatchEvent(new Event('focus'))
 assert.equal(ctx.state,'running')
})

test('После выхода из экономии заряда эхо возвращается только на широком экране',async t=>{
 const {ctx}=await setup(t,true)
 const {compact}=await import('../docs/js/display-budget.mjs')
 const delay=t.mock.method(ctx,'createDelay')
 compact.matches=true
 t.after(()=>{compact.matches=false})
 document.documentElement.hasAttribute=()=>false
 document.dispatchEvent(new Event('spire-power'))
 assert.equal(delay.mock.callCount(),0)
 compact.matches=false
 document.dispatchEvent(new Event('spire-power'))
 assert.equal(delay.mock.callCount(),1)
})

test('Без музыки телефон засыпает сразу, дождавшись всех голосов эффекта',async t=>{
 const {ctx,voices,sound,wake,setLevel}=await setup(t)
 const {compact}=await import('../docs/js/display-budget.mjs')
 compact.matches=true
 t.after(()=>{compact.matches=false})
 setLevel('music',0)
 await Promise.resolve()
 assert.equal(ctx.state,'suspended')
 const suspend=t.mock.method(ctx,'suspend')
 setLevel('music',0)
 sound('forge','right')
 await Promise.resolve()
 assert.equal(ctx.state,'running')
 const tail=voices.sort((a,b)=>a.stopAt-b.stopAt).pop()
 for(const v of voices)v.onended()
 assert.equal(ctx.state,'running')
 tail.onended()
 assert.equal(ctx.state,'suspended')
 wake()
 t.mock.timers.tick(2500)
 assert.equal(ctx.state,'suspended')
 assert.equal(suspend.mock.callCount(),1)
 sound('click')
 assert.equal(ctx.state,'running')
})

test('Ковка · удар и звон металла, искры, затем аккорд появления ★ на шине эффектов',async t=>{
 const {ctx,voices,events,sound,setLevel,toggleSound}=await setup(t)
 const right=sound('forge','right')
 const pitch=voices[0].frequency.value
 assert.equal(typeof right,'function')
 right()
 assert.ok(voices.every(v=>v.stopAt<8.02),'Звон гаснет при пропуске')
 for(const v of voices.splice(0))v.onended()
 sound('forge','left')
 assert.notEqual(voices[0].frequency.value,pitch)
 for(const v of voices.splice(0))v.onended()
 sound('forge','center')
 const hit=voices.filter(v=>v.startAt===ctx.currentTime&&v.frequency)
 assert.ok(hit.some(v=>v.frequency.value<300))
 assert.ok(hit.filter(v=>v.frequency.value>1000).length>=2)
 assert.ok(voices.some(v=>v.buffer&&v.output.type==='bandpass'&&v.startAt>8&&v.startAt<8.2))
 assert.equal(voices.filter(v=>v.startAt>=8.4).length,0,'Аккорд ждёт раскрытия карты')
 const goldStart=voices.length
 sound('forge','gold')
 const chime=voices.slice(goldStart).filter(v=>v.startAt>=8&&v.startAt<8.1&&v.frequency?.value<1100)
 const finishStart=voices.length
 sound('bossFinish')
 const finish=voices.slice(finishStart)
 assert(finish.some(v=>v.frequency?.value===155)&&finish.some(v=>v.buffer))
 assert.ok(new Set(chime.map(v=>v.frequency.value)).size>=3)
 const bus=hit[0].output.output
 assert.equal(bus.gain.target,.3)
 for(const voice of voices){
  const envelope=voice.buffer?voice.output.output:voice.output
  assert.equal(envelope.output,bus)
  assert.ok(voice.stopAt>voice.startAt&&voice.stopAt<ctx.currentTime+1.5)
  voice.onended()
  assert.equal(voice.output,null)
  assert.equal(envelope.output,null)
 }
 t.mock.timers.tick(2400)
 assert.equal(ctx.state,'running')
 t.mock.timers.tick(101)
 assert.equal(ctx.state,'suspended')
 sound('forge','right')
 assert.equal(ctx.state,'running')
 events.deactivated()
 assert.equal(ctx.state,'suspended')
 const inBackground=voices.length
 sound('magnet')
 assert.equal(voices.length,inBackground)
 events.activated()
 assert.equal(ctx.state,'suspended','Возврат без музыки не будит аудиопоток до первого эффекта')
 sound('doubloons')
 assert.equal(ctx.state,'running')
 assert(voices.length>inBackground)
 const count=voices.length
 document.hidden=true
 sound('forge')
 document.hidden=false
 toggleSound()
 sound('forge')
 sound('bossFinish')
 assert.equal(voices.length,count)
 setLevel('effects',50)
 setLevel('effects',0)
 sound('forge')
 assert.equal(voices.length,count)
 assert.equal(bus.gain.target,0)
})

test('Звуки действий и семи биомов различаются, укладываются в бюджет и отключают все узлы',async t=>{
 const {ctx,voices,sound,release}=await setup(t,true)
 const seen=new Set()
 function check(type,min,max,cue){
  sound(type,cue)
  const end=Math.max(...voices.map(v=>v.stopAt))-ctx.currentTime
  assert(end>=min&&end<=max,type+' '+(cue||'')+' '+end)
  const signature=JSON.stringify(voices.map(v=>[v.type,v.frequency?.value,v.output.frequency?.value,v.startAt]))
  assert(!seen.has(signature),cue||type)
  seen.add(signature)
  release()
 }
 for(const type of ['click','heal','poison','phase','cardTap','cardPlay','potion','buy','freeze','reroll','rest','page','defeat','fullGuard','legendary']){
  check(type,.06,.35)
 }
 for(const id of ['cellar','forge','citadel','harbor','greenhouse','hearth','library'])check('biome',.7,1,id)
 for(const pose of ['victory-wheel','love','shock','rage','sad']){
  sound('mascot',pose)
  assert([1,2].includes(release().length))
  ctx.currentTime+=.49
  sound('mascot','love')
  assert.equal(voices.length,0)
  ctx.currentTime+=.01
 }
})

test('Комбо поднимает тон до квинты, а сильный удар добавляет обертон и громкость',async t=>{
 const {sound,voices,release}=await setup(t,true)
 const random=t.mock.method(Math,'random',()=>.5)
 for(const type of ['cardPlay','damage','lightning','rattle','salvo']){
  const notes=[1,2,3,4,50].map(combo=>{
   sound(type,{combo})
   return release().find(v=>v.frequency).frequency.value
  })
  assert.deepEqual(notes.map(f=>Math.round(12*Math.log2(f/notes[0]))),[0,2,4,7,7])
 }
 for(const type of ['damage','cardTap']){
  const pitches=[0,.5,.999].map(n=>{
   random.mock.mockImplementation(()=>n)
   sound(type)
   return release().find(v=>v.frequency).frequency.value
  })
  const [low,mid,high]=pitches
  assert(low>=mid*.96&&high<=mid*1.04&&low<mid&&high>mid)
 }
 sound('damage',{value:6})
 const quiet=voices.find(v=>v.frequency).output.gain.peak
 const light=release().length
 sound('damage',{value:20})
 assert(voices.find(v=>v.frequency).output.gain.peak>quiet)
 assert(release().length>light)
})

test('Экономия заряда ограничивает голоса, сохраняет удар босса и возвращает места после onended',async t=>{
 const {ctx,voices,sound,targets,release}=await setup(t,true)
 sound('shield')
 const notes=release().filter(v=>v.frequency)
 assert(notes.length>=4&&notes.length<=5)
 for(let i=0;i<80;i++)sound('lightning',{combo:i+1,delay:35})
 assert(voices.every(v=>v.startAt===ctx.currentTime+.035))
 const offsets=voices.filter(v=>v.buffer).map(v=>v.offset)
 assert.equal(new Set(offsets).size,offsets.length)
 assert(offsets.every(n=>n>=0&&n+.29<=1))
 const start=voices.length
 assert(start>8&&voices[0].output.gain.peak>voices[8].output.gain.peak)
 sound('bossFinish')
 assert.equal(voices[start].startAt,ctx.currentTime+.11)
 assert.equal(targets.at(-2).value,0)
 assert.equal(targets.at(-1).time,ctx.currentTime+.11)
 assert.equal(targets.at(-1).value,.3)
 const fanfare=voices.length
 sound('victory')
 assert(voices[fanfare].startAt>voices[start].startAt)
 assert(release().length<=16)
 sound('bossFinish',{lead:0})
 assert.equal(voices[0].startAt,ctx.currentTime)
 release()
 t.mock.timers.tick(2500)
 assert.equal(ctx.state,'suspended')
})
