import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('На телефоне холсты атмосферы и ударов ограничены даже при высоком DPR',async()=>{
 globalThis.window={devicePixelRatio:3}
 globalThis.matchMedia=()=>({matches:true})
 try{
  const {atmosphereRatio,fxRatio}=await import('../docs/js/display-budget.mjs?compact')
  assert(atmosphereRatio()<=.6)
  assert(fxRatio()<=1.3)
 }finally{
  delete globalThis.window
  delete globalThis.matchMedia
 }
})

test('Атмосфера работает только на главной и в бою, до 12 кадров/с и 7 секунд бездействия на телефоне',()=>{
 const idle=readFileSync(new URL('../docs/js/idle.mjs',import.meta.url),'utf8').replace(/\s/g,'')
 assert.match(idle,/consthidden=page!=='home'&&page!=='battle'/)
 assert.match(idle,/if\(scene!==next\|\|canvas.hidden!==hidden\)\{canvas.hidden=hidden/)
 assert.match(idle,/if\(canvas.hidden\)return/)
 assert.match(idle,/if\(!canvas.hidden&&!frame&&!timer\)/)
 assert(Number(idle.match(/interval=1000\/\(compact\.matches\?(\d+):/)?.[1])<=12)
 assert(Number(idle.match(/nap=setTimeout\(sleep,compact\.matches\?(\d+):/)?.[1])<=7000)
})

test('На телефоне музыка планируется каждые 400 мс без стереопанорамы и эха',async t=>{
 const {createMusic}=await import('../docs/js/music.mjs')
 const starts=[],stops=[]
 const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}}
 const node=()=>({
  gain:param,frequency:param,detune:param,Q:{},connect(to){return to},disconnect(){},setPeriodicWave(){},
  start(time){starts.push(time)},stop(time){stops.push(time)}
 })
 const ctx=Object.assign(new EventTarget(),{
  currentTime:0,state:'running',sampleRate:8000,createGain:node,createOscillator:node,createBufferSource:node,
  createPeriodicWave:node,createBiquadFilter:node,createDelay:assert.fail,createStereoPanner:assert.fail,
  createBuffer:(channels,n)=>({getChannelData:()=>new Float32Array(n)})
 })
 t.mock.timers.enable({apis:['setTimeout']})
 const music=createMusic(ctx,node(),false,true)
 music.set({place:'battle',type:'boss',act:4,enemy:'archon',phase:2,hero:'pack'})
 assert(starts.at(-1)>.8&&starts.at(-1)<.92)
 const initial=starts.length
 ctx.currentTime=.399
 t.mock.timers.tick(399)
 assert.equal(starts.length,initial)
 ctx.currentTime=.4
 t.mock.timers.tick(1)
 assert(starts.length>initial)
 for(let i=2;i<=20;i++){
  ctx.currentTime=.4*i
  t.mock.timers.tick(400)
 }
 const events=[...starts.map(t=>[t,1]),...stops.map(t=>[t,-1])].sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 let active=0,peak=0
 for(const [,d] of events)peak=Math.max(peak,active+=d)
 assert(peak>12&&peak<=16,'Одновременных голосов · '+peak)
 const pending=starts.filter(t=>t>ctx.currentTime).length
 assert(pending>0)
 music.set({place:'map',biome:'forge'})
 assert.equal(stops.filter(t=>t===ctx.currentTime).length,pending)
 music.stop()
})

test('Спрайты · SVG до декодирования, повторное использование, вытеснение по давности обращения',async t=>{
 const media={matches:true}
 const released=[],sizes=[]
 let serial=0
 class Image{
  async decode(){}
  setAttribute(){}
  cloneNode(){return this}
  get outerHTML(){return '<img class="'+this.className+'" src="'+this.src+'">'}
 }
 class Canvas{
  getContext(){return {drawImage(){}}}
  toBlob(done){sizes.push([this.width,this.height]);done(new Blob())}
 }
 for(const [key,value] of Object.entries({Image,createImageBitmap:()=>{},matchMedia:()=>media,
  window:{devicePixelRatio:3},document:{createElement:()=>new Canvas()}})){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{configurable:true,value})
  t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key])
 }
 t.mock.method(URL,'createObjectURL',()=>'blob:'+(++serial))
 t.mock.method(URL,'revokeObjectURL',url=>released.push(url))
 const {sprite,mountSprites}=await import('../docs/js/sprite-cache.mjs')
 const card=id=>sprite('card',id)
 const first=card('strike')
 assert.match(first,/^<svg /)
 assert.match(card('strike'),/^<svg /)
 const key=first.match(/data-sprite="([^"]+)"/)[1]
 let shown
 const node={dataset:{sprite:key},isConnected:true,replaceWith(img){shown=img}}
 mountSprites({querySelectorAll:()=>[node]})
 const flush=()=>new Promise(resolve=>setImmediate(resolve))
 await flush()
 assert.deepEqual(sizes,[[240,150]])
 assert.equal(shown.src,'blob:1')
 assert.equal(shown.alt,'')
 assert.match(card('strike'),/img class="sprite-baked".*blob:1"/)
 for(let i=1;i<96;i++)card('art'+i)
 await flush()
 assert.equal(released.length,0)
 card('strike')
 card('next')
 await flush()
 assert.deepEqual(released,['blob:2'])
 assert.match(card('strike'),/blob:1"/)
 assert.match(card('art1'),/^<svg /)
 await flush()
 media.matches=false
 assert.match(card('strike'),/^<svg /)
 media.matches=true
 const fail=t.mock.method(Canvas.prototype,'getContext',()=>null)
 assert.match(card('noCanvas'),/^<svg /)
 await flush()
 assert.match(card('noCanvas'),/^<svg /)
 fail.mock.restore()
 Image.prototype.decode=async function(){if(this.src.startsWith('blob:'))throw Error('PNG')}
 assert.match(card('broken'),/^<svg /)
 await flush()
 assert.equal(released.at(-1),'blob:'+serial)
 assert.match(card('broken'),/^<svg /)
 const count=serial
 const BlobClass=globalThis.Blob
 try{
  globalThis.Blob=undefined
  assert.match(card('noBlob'),/^<svg /)
  await flush()
  assert.equal(serial,count)
 }finally{globalThis.Blob=BlobClass}
})

test('На мобильных костры карты, ореолы и боевые гирлянды статичны, тени карт компактны',()=>{
 const styles=name=>readFileSync(new URL('../docs/css/'+name+'.css',import.meta.url),'utf8')
 const mobile=styles('idle').split('@media (max-width:520px),(pointer:coarse){').at(-1)
 for(const selector of ['.node.rest>svg>g>g','#fighter:before','.creature:before','.fullhero:before','[data-page=battle] .winter-lights']){
  const rule=mobile.split('}').find(rule=>rule.includes(selector))
  assert(rule?.includes('animation:none'),selector)
 }
 for(const selector of ['.handcard .card','.handcard.chosen','.handcard.aim-source']){
  const shadow=mobile.split(selector+'{box-shadow:')[1]?.split('}')[0]
  assert(shadow,selector)
  for(const layer of shadow.split(',')){
   const blur=layer.trim().replace(/^inset /,'').split(/\s+/)[2]
   assert(parseFloat(blur)<=6,layer)
  }
 }
 for(const name of ['game','idle','travel','v611'])assert.doesNotMatch(styles(name),/backdrop-filter\s*:/)
 assert.doesNotMatch(styles('game'),/\.creature\s+svg\{[^}]*animation:breathe/)
})
