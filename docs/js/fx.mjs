import {compact,fxRatio,saving,observeActivity} from './display-budget.mjs'
import {biomeId} from './biomes.mjs'
import {createMusic} from './music.mjs'

const get = id=> document.getElementById(id)
const defaults={music:62,effects:72}
const read=(key,fallback)=>{try{return localStorage.getItem('spire.'+key)??fallback}catch{return fallback}}
const store=(key,value)=>{try{localStorage.setItem('spire.'+key,value)}catch{}}
const levels={...defaults}
for(const key of Object.keys(defaults)){
 const v=Number(read(key,defaults[key]))
 if(v>=0&&v<=100)levels[key]=v
}
let muted=read('muted','0')==='1', ctx, bus, musicBus, music, wind
let scene={place:'home',act:1},sleepTimer=0,foreground=true
const light=()=>compact.matches||saving()
function budget(){music?.setLight(light())}
compact.addEventListener?.('change',budget)
document.addEventListener('spire-power',budget)
function deferSleep(){
 clearTimeout(sleepTimer)
 if(!ctx||(!muted&&levels.music))return
 sleepTimer=setTimeout(()=>{
  if(muted||!levels.music)ctx.suspend?.().catch(()=>{})
 },2500)
}
function resume(){
 if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
}
export const isMuted=()=>muted||!(levels.music||levels.effects)
export const mix=()=>({...levels,muted})
function applyMix(){
 if(!ctx)return
 const ramp=(node,level)=>{
  const t=ctx.currentTime
  node.gain.cancelScheduledValues(t)
  node.gain.setTargetAtTime(muted?0:level,t,.018)
 }
 ramp(bus,levels.effects*.006)
 ramp(musicBus,levels.music*.01)
 if(levels.music&&!muted)music.set(scene)
 else music.stop()
 deferSleep()
}
export function setLevel(channel,value){
 if(!Object.hasOwn(levels,channel)||!Number.isFinite(value))return
 levels[channel]=Math.max(0,Math.min(100,Math.round(value)))
 store(channel,levels[channel])
 if(levels[channel]){muted=false;store('muted',0)}
 wake()
 applyMix()
}
export function toggleSound(){
 muted=!isMuted()
 if(!muted&&!levels.music&&!levels.effects){
  Object.assign(levels,defaults)
  for(const k of Object.keys(levels))store(k,levels[k])
 }
 store('muted',+muted)
 wake()
 applyMix()
 if(!muted)sound('block')
}
export function soundtrack(place,s,chapter=0){
 const battle=place==='battle'?s?.battle:null
 const lead=battle?.enemies.find(e=>e.hp>0)
 scene=lead?{place:'battle',type:battle.type,enemy:lead.id,phase:lead.phase,act:s.act,seed:s.seed+'-'+s.path.at(-1)}:
  {place:['home','shop'].includes(place)?place:'map',act:chapter||s?.act||1}
 scene.hero=s?.hero
 scene.biome=biomeId(s||{},scene.act)
 if(music&&!muted&&levels.music)music.set(scene)
}
export function wake(){
 if(isMuted()||document.hidden||!foreground)return
 if(!ctx){
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  ctx=new Audio({latencyHint:'playback'})
  const master=ctx.createDynamicsCompressor()
  master.threshold.value=-10;master.knee.value=12;master.ratio.value=5
  master.attack.value=.005;master.release.value=.24;master.connect(ctx.destination)
  bus=ctx.createGain();musicBus=ctx.createGain()
  for(const node of [bus,musicBus]){node.gain.value=0;node.connect(master)}
  wind=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const data=wind.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  music=createMusic(ctx,musicBus,light())
  applyMix()
 }
 // После тишины без музыки контекст возобновляет сам эффект.
 if(levels.music)resume()
}
function env(src,duration,volume,delay,output=src){
 const at=ctx.currentTime+delay, v=ctx.createGain()
 v.gain.setValueAtTime(.0001,at)
 v.gain.exponentialRampToValueAtTime(volume,at+.008)
 v.gain.exponentialRampToValueAtTime(.0001,at+duration)
 output.connect(v).connect(bus)
 src.onended=()=>{src.disconnect();if(output!==src)output.disconnect();v.disconnect();src.onended=null}
 src.start(at);src.stop(at+duration+.01)
 return ()=>{
  if(!src.onended)return
  const now=ctx.currentTime
  v.gain.cancelScheduledValues(now)
  v.gain.setTargetAtTime(.0001,now,.004)
  src.stop(now+.018)
 }
}
function note(freq,dur,volume,type='sine',delay=0,end=freq){
 const osc=ctx.createOscillator(); osc.type=type
 osc.frequency.setValueAtTime(freq,ctx.currentTime+delay)
 osc.frequency.exponentialRampToValueAtTime(end,ctx.currentTime+delay+dur)
 return env(osc,dur,volume,delay)
}
function noise(dur,freq,vol,delay=0){
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
 src.buffer=wind; filter.type='bandpass';filter.frequency.value=freq
 src.connect(filter);return env(src,dur,vol,delay,filter)
}
// Удары запрашиваются в кадре касания. Ничего из следующего такта не
// планируется в Web Audio заранее. При пропуске гасим и оставшийся звон.
function forge(cue){
 const tails=[]
 if(cue==='gold'){
  for(const [i,hz] of [659.26,830.61,987.77].entries()){
   const at=i*.045
   tails.push(note(hz,.85,.115,'sine',at),note(hz*2.01,.31,.024,'sine',at))
  }
 }else{
  const final=cue==='center',ratio=final?1:cue==='right'?1.18:1.32
  tails.push(note(216*ratio,final?.19:.115,final?.38:.23,'triangle',0,final?64:98),
   noise(.065,1850*ratio,final?.43:.27))
  // Негармоничные резонансы наковальни. Верхние затихают первыми.
  for(const [hz,tail,level] of [[548,.62,.135],[1162,.74,.105],[1170,.48,.055],[2045,.32,.067],[3230,.19,.037]]){
   tails.push(note(hz*ratio,tail*(final?1:.56),level*(final?1:.75)))
  }
  tails.push(noise(final?.56:.19,3100,final?.19:.11,.035))
  if(final)tails.push(noise(.36,4350,.095,.135))
 }
 return ()=>tails.forEach(stop=>stop())
}
export function sound(type,cue){
 if(!ctx||muted||!levels.effects||document.hidden||!foreground)return
 if(!levels.music){resume();deferSleep()}
 switch(type){
  case 'forge':return forge(cue||'center')
  case 'doubloons':
   note(1150,.12,.08,'sine',0,1460);note(1770,.19,.055,'sine',.04);break
  case 'kegs':
   note(260,.105,.15,'triangle',0,74);noise(.075,2230,.05,.05);break
  case 'magnet':
   note(282,.21,.115,'sine',0,863);note(483,.18,.05,'triangle',.04,732);break
  case 'salvo':case 'detonate':
   note(type==='salvo'?142:94,.29,.26,'triangle',0,36);noise(.22,610,.23);break
  case 'bossFinish':
   // Низкий раскат, удар металла и короткий стеклянный хвост перед фанфарами.
   noise(.18,720,.44);noise(.2,4100,.18,.018)
   note(155,.32,.51,'sine',0,38);note(304,.15,.23,'triangle',0,76)
   for(const hz of [587.33,880,1760])note(hz,.34,.094,'sine',.032)
   break
  case 'dragonBreath':
   noise(.43,530,.17);noise(.29,1760,.067,.08)
   note(162,.42,.16,'triangle',0,49);note(83,.36,.15,'sine',.065,39);break
  case 'emberClaw':
   noise(.16,1910,.09);note(235,.19,.09,'triangle',0,68);break
  case 'toScale':case 'toFlame':
   noise(.17,920,.055)
   for(let i=0;i<3;i++)note((type==='toScale'?[392,587,784]:[370,277,185])[i],.22,.056,'sine',i*.047)
   break
  case 'victory':
   ;[329.63,493.88,659.26,830.61,987.77].forEach((f,i)=>{
    note(f,.8,.147,'triangle',i*.102); note(f/2,.83,.09,'sine',i*.102)
   });break
  case 'damage':case 'death':
   noise(.19,2400,.43); note(220,.21,.51,'triangle',.04,34);note(640,.16,.058,'triangle',0,120);break
  case 'lightning':noise(.39,3200,.6);note(1100,.23,.08,'triangle',0,65);break
  case 'shield':
   for(let i=0;i<9;i++)note(1080+Math.random()*2650,.4,.06,'sine',i*.023)
   noise(.2,4200,.29);break
  case 'block':note(638,.38,.16); note(1514,.54,.11);noise(.12,540,.35);break
  case 'summon':case 'bless':
   noise(.34,720,.13);note(247,.38,.1,'sine',0,494);note(740,.42,.065,'sine',.085);break
  case 'rattle':
   noise(.13,1440,.17);note(146,.28,.14,'triangle',0,82);note(587,.39,.09,'sine',.024);break
  case 'jump':note(330,.16,.13,'sine',0,988);note(660,.18,.1,'sine',.11);break
  case 'intercept':noise(.12,820,.2);note(219,.17,.18,'triangle',0,96);break
  case 'rebirth':noise(.33,950,.2);note(294,.47,.12,'sine',0,588);note(880,.54,.09,'sine',.09);break
  case 'hunt':noise(.14,950,.17);break
  case 'depart':break
  case 'gold':case 'relic':note(1174,.22,.11);note(1760,.38,.14,'sine',.084);break
  case 'heal':case 'poison':case 'phase':note(240,.4,.16,'sine',0,730);note(480,.36,.076,'triangle',.1,1460);break
  case 'draw':for(let i=0;i<3;i++) noise(.13,2600,.17,i*.055); break
  default:note(455,.09,.121,'triangle',0,225)
 }
}

const parts=[], reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
let raf=0, layer, pen, w,h,ratio
function size(){
 if(!layer?.hasAttribute('data-active'))return
 const r=layer.getBoundingClientRect()
 w=r.width; h=r.height;ratio=fxRatio()
 layer.width=Math.round(w*ratio);layer.height=Math.round(h*ratio)
 pen=layer.getContext('2d');pen.scale(ratio,ratio)
}
window.addEventListener('resize',size)
document.addEventListener('spire-power',size)
function stopParticles(){
 if(!layer)return
 cancelAnimationFrame(raf)
 raf=parts.length=0
 layer.removeAttribute('data-active')
 layer.width=layer.height=0
}
function point(selector){
 const el=document.querySelector(selector)
 if(!el)return null
 const a=el.getBoundingClientRect(),b=layer.getBoundingClientRect()
 return [a.x+a.width/2-b.x,a.y+a.height*.46-b.y]
}
function frame(t){
 pen.clearRect(0,0,w,h)
 for(let i=parts.length-1;i>=0;i--){
  const p=parts[i], a=(t-p.t)/p.life
  if(a<0)continue
  if(a>=1){parts.splice(i,1);continue}
  pen.save()
  pen.globalAlpha=Math.min(1,3*(1-a));pen.fillStyle=p.color
  pen.translate(p.x+p.vx*a,p.y+p.vy*a+p.g*a*a)
  if(p.txt){
    pen.font='900 '+(p.big?32:25)+'px Georgia';pen.textAlign='center'
    pen.strokeStyle='#1b0e21';pen.lineWidth=5;pen.lineJoin='round'
    pen.strokeText(p.txt,0,0);pen.fillText(p.txt,0,0)
  }else if(p.bolt){
    pen.beginPath();pen.moveTo(0,0)
    for(let n=1;n<14;n++)pen.lineTo(p.bolt[0]*n/14+Math.random()*34-17,p.bolt[1]*n/14+Math.random()*18-9)
    pen.lineTo(...p.bolt);pen.lineWidth=7;pen.strokeStyle='#815cff';pen.stroke()
    pen.lineWidth=2;pen.strokeStyle='#efffff';pen.stroke()
  }else{
    pen.rotate(p.rot+a*6)
    if(p.circle){pen.beginPath();pen.arc(0,0,p.size*(1-a),0,Math.PI*2);pen.fill()}
    else {pen.beginPath();pen.moveTo(-p.size,0);pen.lineTo(p.size*1.6,2);pen.lineTo(0,5);pen.fill()}
  }
  pen.restore()
 }
 if(parts.length)raf=requestAnimationFrame(frame)
 else stopParticles()
}
export function burst(fx, buzz){
 if(!foreground||!fx.length)return
 layer??=get('particles')
 if(!layer.hasAttribute('data-active')){
  layer.setAttribute('data-active','')
  size()
 }
 const eco=saving()
 let impact=0
 const played=new Set(),offset={}
 for(const e of fx){
  const k=e.type
  if(!played.has(k)) {sound(k);played.add(k)}
  if(k==='relic'){
   document.querySelectorAll('[data-relic]').forEach(x=>{if(x.dataset.relic===e.id)x.classList.add('flashed')});continue
  }
  if(k==='drone'){buzz('medium');continue}
  if(k==='draw')continue
  const spirit=e.target==='pack'
  const dest=spirit?'.spirit-slot[data-spirit="'+e.sid+'"]':e.target==='hero'?'#fighter':'#foe'+Number(e.target)
  if(spirit){
   const slot=document.querySelector(dest)
   if(reduce||!slot)continue
   slot.classList.add('bfx-arrival')
   const sprite=slot.querySelector(':scope > svg')
   sprite?.animate([{opacity:0,translate:'0 18px',scale:.3},{opacity:1,translate:'0 -5px',scale:1.15,offset:.7},
    {opacity:1,translate:'0 0',scale:1}],{duration:380,delay:e.slot*65,fill:'backwards'})
  }
  const [x,y]=point(dest)||point('.resolved .counter-item')||point('.prize')||[w*.5,h*.34]
  const t=performance.now()+Math.min(480,(offset[e.target]||0)*105)
  offset[e.target]=(offset[e.target]||0)+1
  const color=({damage:'#ff8967',block:'#7ee2ff',shield:'#fffac0',heal:'#8bffab',poison:'#b2f457',lightning:'#a8dcff',death:'#fc7154',summon:'#54ffda'})[k]||'#ffdb73'
  const big=e.value>=18 || ['death','victory','phase'].includes(k)
  if(k==='damage'||big||k==='lightning'){
   impact=Math.max(impact,big?2:1)
   if(!reduce)document.querySelector(dest)?.animate([{transform:'translateX(-4px)',filter:'brightness(3)'},{transform:'translateX(5px)'},{transform:'translateX(0)'}],{duration:245,delay:t-performance.now()})
  }
  if(e.value>0)parts.push({x,y,vx:Math.random()*26-13,vy:-86,g:22,t,life:930,txt:(['damage','poison','lightning'].includes(k)?'−':'+')+e.value,color,big})
  if(reduce)continue
  if(k==='lightning'){
   const [sx,sy]=point('#fighter')||[x-60,y-140]
   parts.push({x:sx,y:sy,vx:0,vy:0,g:0,t,life:225,bolt:[x-sx,y-sy],color})
  }
  for(let n=0;n<(eco?6:big?35:13)&&parts.length<360;n++){
   const a=Math.random()*Math.PI*2,r=35+Math.random()*(big?160:65)
   parts.push({x,y,t,life:290+Math.random()*490,vx:Math.cos(a)*r,vy:Math.sin(a)*r-55,g:93,rot:a,size:Math.random()*(k==='shield'?14:6)+2,circle:['poison','heal'].includes(k),color:n%4?color:'#fff6dc'})
  }
 }
 if(impact){
  buzz(impact===2?'heavy':'medium')
  if(!reduce)get('game').animate([0,1,-1,.45,-.3,0].map(n=>({transform:'translate('+n*impact*2+'px,'+n*impact+'px)'})),180)
 }
 if(!parts.length)stopParticles()
 else if(!raf)raf=requestAnimationFrame(frame)
}

observeActivity(active=>{
 foreground=active
 if(active){if(ctx)wake()}
 else{
  clearTimeout(sleepTimer)
  stopParticles()
  ctx?.suspend?.().catch(()=>{})
 }
})
