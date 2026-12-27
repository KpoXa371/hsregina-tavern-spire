import test from 'node:test'
import assert from 'node:assert/strict'

// Сохраняем команды Web Audio, чтобы проверить удар и перезвон на одной шкале времени.
function audioGraph(){
 const voices=[]
 const param=()=>({
  setValueAtTime(value){this.value=value},
  exponentialRampToValueAtTime(value,time){assert.ok(value>0&&Number.isFinite(time))},
  setTargetAtTime(value){this.target=value},cancelScheduledValues(){}
 })
 const node=()=>({
  connect(to){this.output=to;return to},disconnect(){this.output=null},
  start(t){this.startAt=t;voices.push(this)},stop(t){this.stopAt=t}
 })
 const ctx=Object.assign(new EventTarget(),{
  currentTime:8,sampleRate:24000,state:'running',destination:node(),
  createGain:()=>({...node(),gain:param()}),
  createOscillator:()=>({...node(),frequency:param()}),
  createBufferSource:node,createPeriodicWave:node,
  createBuffer:(channels,length)=>({getChannelData:()=>new Float32Array(length)}),
  createBiquadFilter:()=>({...node(),frequency:param(),Q:param()}),
  createDelay:()=>({...node(),delayTime:param()}),
  createDynamicsCompressor:()=>({...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}})
 })
 return {ctx,voices}
}

test('Ковка · удар и звон металла, искры, затем аккорд появления ★ на шине эффектов',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const {ctx,voices}=audioGraph()
 ctx.suspend=async()=>{ctx.state='suspended'}
 ctx.resume=async()=>{ctx.state='running'}
 const window=new EventTarget(),events={}
 window.Telegram={WebApp:{onEvent(name,fn){events[name]=fn}}}
 window.AudioContext=class{constructor(){return ctx}}
 const localStorage={getItem:()=>null,setItem(){}}
 for(const [key,value] of Object.entries({window,localStorage,document:new EventTarget(),matchMedia:()=>({matches:false})})){
  const saved=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{configurable:true,value})
  t.after(()=>saved?Object.defineProperty(globalThis,key,saved):delete globalThis[key])
 }
 const {sound,setLevel,toggleSound}=await import('../docs/js/fx.mjs')
 setLevel('music',0)
 setLevel('effects',50)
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
