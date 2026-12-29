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
let muted=read('muted','0')==='1', ctx, bus, musicGain, musicBus, wind
let scene={place:'home',act:1},sleepTimer=0,foreground=true,paused=false
let voices=0,voiceLimit=16,lastMascot=-Infinity,bossImpact=-Infinity
function budget(){musicBus?.setLight(saving(),compact.matches)}
document.addEventListener('spire-power',budget)
compact.addEventListener?.('change',budget)
function sleepIfSilent(){
 if(!voices&&(muted||!levels.music)&&ctx.state!=='suspended')ctx.suspend?.().catch(()=>{})
}
function deferSleep(){
 clearTimeout(sleepTimer)
 if(!ctx||(!muted&&levels.music))return
 // В том же обработчике касания ещё может начаться звуковой эффект.
 if(compact.matches){
  if(!voices)queueMicrotask(sleepIfSilent)
  return
 }
 sleepTimer=setTimeout(()=>{
  if(muted||!levels.music)ctx.suspend?.().catch(()=>{})
 },2500)
}
function resume(){
 if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
}
const inactive=()=>paused||document.hidden||!foreground
function syncAudio(){
 if(!ctx)return
 if(inactive()){
  clearTimeout(sleepTimer)
  ctx.suspend?.().catch(()=>{})
 }else if(!muted&&levels.music)ctx.resume().catch(()=>{})
}
export function pauseAudio(enabled){
 if(paused===enabled)return
 paused=enabled
 syncAudio()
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
 ramp(musicGain,levels.music*.01)
 if(levels.music&&!muted)musicBus.set(scene)
 else musicBus.stop()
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
 const act=chapter||s?.act||1
 scene={place,act,hero:s?.hero,biome:biomeId(s||{},act)}
 if(place==='result')scene.won=!!(s?.won||s?.trueEnding)
 if(place==='battle'||place==='bossIntro'){
  // Гибель первого врага в отряде не должна менять тему посреди боя.
  const battle=s.battle,lead=battle?.enemies[0]
  scene.type=place==='bossIntro'?'boss':battle.type
  scene.enemy=lead?.id||s.enemy
  if(scene.enemy==='archon')scene.facet=lead?.facet||s.facet
  scene.phase=lead?.phase||1
  if(battle)scene.seed=s.seed+'-'+s.path.at(-1)
 }
 if(musicBus&&!muted&&levels.music)musicBus.set(scene)
}
export function wake(){
 if(isMuted()||inactive())return
 if(!ctx){
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  ctx=new Audio({latencyHint:'playback'})
  const master=ctx.createDynamicsCompressor()
  master.threshold.value=-10;master.knee.value=12;master.ratio.value=5
  master.attack.value=.005;master.release.value=.24;master.connect(ctx.destination)
  bus=ctx.createGain();musicGain=ctx.createGain()
  for(const node of [bus,musicGain]){node.gain.value=0;node.connect(master)}
  wind=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const data=wind.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  musicBus=createMusic(ctx,musicGain,saving(),compact.matches)
  applyMix()
 }
 // После тишины без музыки контекст возобновляет сам эффект.
 if(levels.music)resume()
}
const silent=()=>{}
function env(src,duration,volume,delay,output=src,attack=.008){
 const at=ctx.currentTime+delay, v=ctx.createGain()
 // После шестого голоса снижаем уровень новых слоёв ещё до компрессора.
 voices++
 v.gain.setValueAtTime(.0001,at)
 v.gain.exponentialRampToValueAtTime(volume*Math.min(1,6/voices),at+attack)
 v.gain.exponentialRampToValueAtTime(.0001,at+duration)
 output.connect(v).connect(bus)
 src.onended=()=>{
  voices--;src.disconnect();if(output!==src)output.disconnect();v.disconnect();src.onended=null
  // На телефоне не держим аудиопоток открытым после последнего эффекта.
  if(!voices&&compact.matches)sleepIfSilent()
 }
 // Одновременные разряды читают разные участки секундного буфера шума.
 if(src.buffer)src.start(at,(voices-1)/voiceLimit*(1-duration))
 else src.start(at)
 src.stop(at+duration+.01)
 return ()=>{
  if(!src.onended)return
  const now=ctx.currentTime
  v.gain.cancelScheduledValues(now)
  v.gain.setTargetAtTime(.0001,now,.004)
  src.stop(now+.018)
 }
}
function note(freq,dur,volume,type='sine',delay=0,end=freq){
 if(voices>=voiceLimit)return silent
 const osc=ctx.createOscillator(); osc.type=type
 osc.frequency.setValueAtTime(freq,ctx.currentTime+delay)
 osc.frequency.exponentialRampToValueAtTime(end,ctx.currentTime+delay+dur)
 return env(osc,dur,volume,delay)
}
function noise(dur,freq,vol,delay=0,end=freq,attack=.008){
 if(voices>=voiceLimit)return silent
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
 src.buffer=wind; filter.type='bandpass'
 filter.frequency.setValueAtTime(freq,ctx.currentTime+delay)
 if(end!==freq)filter.frequency.exponentialRampToValueAtTime(end,ctx.currentTime+delay+dur)
 src.connect(filter);return env(src,dur,vol,delay,filter,attack)
}
// Удары запрашиваются в кадре касания. Ничего из следующего такта не
// планируется в Web Audio заранее. При пропуске гасим и оставшийся звон.
function forge(cue){
 const tails=[]
 if(cue==='gold'){
  // При плотном звоне сначала отдаём голоса основным нотам, затем обертонам.
  const chord=[659.26,830.61,987.77]
  for(const [i,hz] of chord.entries())tails.push(note(hz,.85,.115,'sine',i*.045))
  for(const [i,hz] of chord.entries())tails.push(note(hz*2.01,.31,.024,'sine',i*.045))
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
function chime(notes,duration,volume,step,delay=0){
 for(const [i,hz] of notes.entries())note(hz,duration,volume,'sine',delay+i*step)
}
function biomeSound(id){
 switch(id){
  case 'cellar':
   noise(.43,660,.19,0,320,.055)
   note(178,.38,.085,'triangle',0,270);note(242,.19,.055,'triangle',.17,165)
   chime([726,1086,737],.35,.082,.055,.4);break
  case 'forge':
   noise(.68,4580,.21,0,850,.065);noise(.12,620,.17)
   note(442,.6,.105,'sine',.31);note(927,.4,.06,'sine',.31);break
  case 'citadel':
   noise(.9,670,.18,0,2900,.23)
   chime([1318.51,1975.53,2637.02],.58,.051,.098,.16);break
  case 'harbor':
   noise(.91,440,.27,0,1900,.18);noise(.52,2340,.1,.25,440,.07)
   note(338,.57,.122,'sine',.36);note(813,.42,.056,'sine',.36);break
  case 'greenhouse':
   chime([1568,2349],.48,.055,.046)
   for(const [i,hz] of [622,466,698].entries())note(hz,.14,.088,'sine',.29+i*.21,hz*1.72)
   break
  case 'hearth':
   noise(.65,360,.32,0,1230,.21)
   noise(.054,3300,.16,.41);noise(.086,1760,.13,.54);noise(.095,2980,.125,.79);break
  case 'library':
   noise(.31,1700,.12,0,3920,.06);noise(.16,2500,.085,.17,1000)
   chime([220,329.63,415.3],.65,.079,.047,.18);break
 }
}
const mascotNotes={'victory-wheel':[659,988],love:[523,659],shock:[1175],rage:[220,165],sad:[392,311]}
const climb=cue=>2**([0,2,4,7][Math.min(3,Math.max(0,(cue?.combo||1)-1))]/12)
const vary=()=>.96+Math.random()*.08
export function sound(type,cue){
 if(!ctx||muted||!levels.effects||inactive())return
 if(type==='mascot'){
  if(!Object.hasOwn(mascotNotes,cue)||ctx.currentTime-lastMascot<.5)return
  lastMascot=ctx.currentTime
 }
 const mobile=compact.matches||saving()
 // Оставляем запас под финальный удар и фанфары даже в длинном комбо.
 voiceLimit=type==='victory'||type==='defeat'?16:type==='bossFinish'?14:12
 if(!levels.music){resume();deferSleep()}
 switch(type){
  case 'forge':musicBus.duck(cue==='gold'?780:480);return forge(cue||'center')
  case 'biome':musicBus.duck(830);biomeSound(cue);break
  case 'legendary':
   musicBus.duck(370);chime([440,659.26,880,1108.73],.204,.108,.045);break
  case 'cardTap':{
   const pitch=vary()
   noise(.075,1910*pitch,.125,0,830*pitch);note(382*pitch,.061,.061,'triangle',0,194*pitch);break
  }
  case 'cardPlay':note(392*climb(cue),.125,.095,'triangle');noise(.073,1700,.065);break
  case 'potion':
   chime([1470,2210],.16,.071,.016)
   note(240,.087,.134,'sine',.093,465);note(193,.11,.115,'sine',.195,318);break
  case 'buy':chime([1175,1760,1568,2349],.185,.097,.043);break
  case 'freeze':
   noise(.065,4850,.24);noise(.11,3680,.19,.042)
   note(2580,.137,.061,'sine',.02,1850);break
  case 'reroll':
   for(let i=0;i<4;i++)noise(.082,1960+i*390,.16,i*.054,1020)
   break
  case 'rest':
   noise(.068,2650,.128);noise(.051,3860,.083,.073);noise(.078,1450,.093,.21)
   chime([261.63,329.63,392],.278,.086,.029);break
  case 'page':noise(.216,980,.12,0,3500,.058);noise(.103,3400,.075,.123,1250);break
  case 'defeat':chime([392,311.13,261.63,130.81],.194,.126,.048);break
  case 'fullGuard':chime([1046.5,1568,2093],.269,.074,.035);break
  case 'mascot':chime(mascotNotes[cue],.162,.057,.086);break
  case 'doubloons':
   note(1150,.12,.08,'sine',0,1460);note(1770,.19,.055,'sine',.04);break
  case 'kegs':
   note(260,.105,.15,'triangle',0,74);noise(.075,2230,.05,.05);break
  case 'magnet':
   note(282,.21,.115,'sine',0,863);note(483,.18,.05,'triangle',.04,732);break
  case 'tide':
   noise(.155,2400,.05,0,740);note(540,.085,.065,'sine',0,1090);note(790,.1,.047,'sine',.055,1390);break
  case 'salvo':case 'detonate':{
   const delay=(cue?.delay||0)/1000,pitch=type==='salvo'?climb(cue):1
   note((type==='salvo'?142:94)*pitch,.29,.26,'triangle',delay,36*pitch)
   noise(.22,610*pitch,.23,delay);break
  }
  case 'bossFinish':{
   const lead=Math.min(110,Math.max(0,cue?.lead??110)),delay=lead/1000,t=ctx.currentTime
   bossImpact=t+delay
   musicBus.duck(550,lead)
   if(lead){
    bus.gain.cancelScheduledValues(t)
    bus.gain.setTargetAtTime(0,t,.006)
    bus.gain.setTargetAtTime(levels.effects*.006,bossImpact,.004)
   }
   // Низкий раскат, удар металла и короткий стеклянный хвост перед фанфарами.
   note(155,.32,.51,'sine',delay,38);noise(.18,720,.44,delay)
   if(!mobile){
    noise(.2,4100,.18,delay+.018);note(304,.15,.23,'triangle',delay,76)
   }
   chime([587.33,880,1760],.34,.094,0,delay+.032)
   break
  }
  case 'dragonBreath':
   noise(.43,530,.17);noise(.29,1760,.067,.08)
   note(162,.42,.16,'triangle',0,49);note(83,.36,.15,'sine',.065,39);break
  case 'emberClaw':
   noise(.16,1910,.09);note(235,.19,.09,'triangle',0,68);break
  case 'toScale':case 'toFlame':
   noise(.17,920,.055)
   for(let i=0;i<3;i++)note((type==='toScale'?[392,587,784]:[370,277,185])[i],.22,.056,'sine',i*.047)
   break
  case 'victory':{
   const delay=Math.max(0,bossImpact+.09-ctx.currentTime)
   musicBus.duck(970+delay*1000)
   ;[329.63,493.88,659.26,830.61,987.77].forEach((f,i)=>{
    note(f,.8,.147,'triangle',delay+i*.102)
    if(!mobile)note(f/2,.83,.09,'sine',delay+i*.102)
   });break
  }
  case 'damage':case 'death':{
   const weight=type==='death'?1:Math.min(1,Math.max(0,((cue?.value??13)-6)/14))
   const pitch=Math.min(2**(7/12),climb(cue)*vary())
   noise(.09+.1*weight,2400*pitch,.2+.23*weight)
   note(220*pitch,.13+.11*weight,.26+.25*weight,'triangle',.017,34*pitch)
   if(weight>.3)note(640*pitch,.16,.058*weight,'triangle',0,120*pitch)
   break
  }
  case 'lightning':{
   const delay=(cue?.delay||0)/1000,pitch=climb(cue)
   note(1100*pitch,.23,.08,'triangle',delay,65*pitch)
   noise(.29,3200*pitch,.41,delay);break
  }
  case 'shield':
   if(mobile)chime([987.77,1318.51,1568,1975.53],.26,.077,.024)
   else for(let i=0;i<9;i++)note(1080+Math.random()*2650,.4,.06,'sine',i*.023)
   noise(.2,4200,.29);break
  case 'block':note(638,.38,.16); note(1514,.54,.11);noise(.12,540,.35);break
  case 'summon':case 'bless':
   noise(.34,720,.13);note(247,.38,.1,'sine',0,494);note(740,.42,.065,'sine',.085);break
  case 'rattle':{
   const delay=(cue?.delay||0)/1000,pitch=climb(cue)
   note(146*pitch,.28,.14,'triangle',delay,82*pitch)
   note(587*pitch,.31,.09,'sine',delay+.024);noise(.13,1440*pitch,.17,delay);break
  }
  case 'jump':note(330,.16,.13,'sine',0,988);note(660,.18,.1,'sine',.11);break
  case 'intercept':noise(.12,820,.2);note(219,.17,.18,'triangle',0,96);break
  case 'rebirth':noise(.33,950,.2);note(294,.47,.12,'sine',0,588);note(880,.54,.09,'sine',.09);break
  case 'hunt':noise(.14,950,.17);break
  case 'depart':break
  case 'gold':case 'relic':note(1174,.22,.11);note(1760,.38,.14,'sine',.084);break
  case 'heal':chime([523.25,659.26,784],.229,.115,.054);break
  case 'poison':
   noise(.295,3150,.175,0,810,.031)
   note(320,.089,.092,'sine',.046,635);note(214,.104,.12,'sine',.154,428);break
  case 'phase':
   note(122,.337,.31,'triangle',0,98);note(183,.305,.132,'sine',.029,147)
   note(148,.221,.28,'sine',0,46);noise(.103,580,.21);break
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
export function burst(fx,buzz,action){
 if(action==='rest')fx=fx.filter(e=>e.type!=='heal')
 if(!foreground||!fx.length)return
 layer??=get('particles')
 if(!layer.hasAttribute('data-active')){
  layer.setAttribute('data-active','')
  size()
 }
 const eco=saving()
 let impact=0
 const played=new Set(),offset={}
 if(action==='buy'||action==='reroll')played.add('gold')
 if(action==='buy')played.add('relic')
 for(const e of fx){
  const k=e.type
  if(!played.has(k)) {sound(k,e);played.add(k)}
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
   if(!reduce)document.querySelector(dest)?.animate([{transform:'translateX(-4px)'},{transform:'translateX(5px)'},{transform:'translateX(0)'}],{duration:245,delay:t-performance.now()})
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
 if(!active)stopParticles()
 syncAudio()
})
