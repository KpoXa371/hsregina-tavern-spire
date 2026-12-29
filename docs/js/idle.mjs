import {atmosphereRatio,compact,observeActivity} from './display-budget.mjs'
import {ENEMIES} from './content.mjs'
import {planFor} from './forecast.mjs'

const floating=new Set(['barleyMoth','cloveCrow','opticDrone','slagOwl','snowglass','bellBat','drone','wisp','ghost','lich','raven','icicle','dragon','witch','beetle','imp','saw','magnet','midnight','queenBee','oracle','archon','keeperVoid'])
const climates={cellar:1,forge:2,citadel:3,harbor:5,greenhouse:6,hearth:7,library:8}
const palette=['#ffaf59','#ffae52','#f8be74','#9edfff','#db91ff','#47efda','#d5fd67','#ff8a32','#c99fff']
const tau=2*Math.PI
// Подложка живёт независимо от кадров ударов, раздачи и жестов.
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const particles=[29,41,20,69,32,28,44,45,17],mobileParticles=[14,18,10,18,16,14,18,18,10]
let scene=-1,still=-1,frame=0,timer=0,nextTick=0,nap=0,canvas,ctx,w,h,saving=false,foreground=true,overlay
const blocked=()=>!foreground||overlay.classList.contains('open')||document.getElementById('mixer')
const paused=()=>saving||reduced.matches||blocked()
const glows=new Map()
function resize(){
 if(!canvas)return
 if(saving){
  if(canvas.width||canvas.height)canvas.width=canvas.height=0
  w=h=0
  return
 }
 if(canvas.hidden)return
 if(!glows.size)prepareGlows()
 const b=canvas.getBoundingClientRect()
 w=Math.round(b.width);h=Math.round(b.height)
 const scale=atmosphereRatio()
 const width=Math.round(w*scale),height=Math.round(h*scale)
 if(canvas.width!==width||canvas.height!==height){
  canvas.width=width;canvas.height=height
  ctx.setTransform(scale,0,0,scale,0,0)
  still=-1
 }
 if(!reduced.matches)still=-1
 else if(!blocked()&&w&&h&&still!==scene){draw(1);still=scene}
}
// Один маленький прозрачный холст на оттенок, общий для пылинок и больших ореолов.
function prepareGlows(){
 for(const c of [...palette,'#fe6b1a','#ffb32a','#ffb743','#ebebff','#4fc3ff','#82fff2','#ffc249','#cdacf8','#682ef7']){
  const dot=document.createElement('canvas')
  dot.width=dot.height=96
  const brush=dot.getContext('2d')
  const glow=brush.createRadialGradient(48,48,0,48,48,48)
  glow.addColorStop(0,c);glow.addColorStop(1,c+'00')
  brush.fillStyle=glow;brush.fillRect(0,0,96,96)
  glows.set(c,dot)
 }
}
function light(x,y,r,c,a){
 ctx.globalAlpha=Math.min(1,Math.max(0,a))
 ctx.drawImage(glows.get(c),x-r,y-r,r*2,r*2)
}
function torch(x,y,t,k){
 ctx.save()
 ctx.translate(x,y)
 ctx.scale(k,k)
 const z=.88+.09*Math.sin(t*7)+.035*Math.sin(t*17)
 light(0,-11,75,'#fe6b1a',z*.45)
 light(0,-11,36,'#ffb32a',z*.6)
 ctx.globalAlpha=.89
 ctx.fillStyle='#321c26';ctx.strokeStyle='#c08346';ctx.lineWidth=1.6
 ctx.beginPath();ctx.moveTo(-11,0);ctx.lineTo(11,0);ctx.lineTo(4,17);ctx.lineTo(1,34)
 ctx.lineTo(-2,34);ctx.lineTo(-5,17);ctx.closePath();ctx.fill();ctx.stroke()
 ctx.scale(1,z)
 const bend=Math.sin(t*5)*5
 for(const [size,c] of [[1,'#ff813a'],[.76,'#ffc554'],[.45,'#fffed2']]){
  ctx.save();ctx.scale(size,size);ctx.fillStyle=c
  ctx.beginPath();ctx.moveTo(-7,1);ctx.quadraticCurveTo(-15,-8,-6,-19)
  ctx.lineTo(-4,-13);ctx.quadraticCurveTo(3,-22,bend-5,-42)
  ctx.quadraticCurveTo(10+bend,-28,5,-12);ctx.lineTo(11,-19)
  ctx.quadraticCurveTo(14,-8,7,1);ctx.closePath();ctx.fill();ctx.restore()
 }
 ctx.restore()
}
function gear(x,y,r,angle,teeth){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle)
 ctx.globalAlpha=.56;ctx.strokeStyle='#d5914e';ctx.fillStyle='#865234';ctx.lineWidth=1.5
 ctx.beginPath()
 for(let n=0;n<teeth;n++){
  for(const [step,f] of [[0,.82],[.14,1],[.52,1],[.63,.82]]){
   const a=tau*(n+step)/teeth
   ctx.lineTo(Math.cos(a)*f*r,Math.sin(a)*f*r)
  }
 }
 ctx.closePath();ctx.moveTo(.68*r,0);ctx.arc(0,0,r*.68,0,tau,true);ctx.fill();ctx.stroke()
 ctx.lineWidth=r*.077
 for(let n=0;n<6;n++){
  ctx.rotate(tau/6);ctx.beginPath();ctx.moveTo(0,r*.21);ctx.lineTo(0,r*.69);ctx.stroke()
 }
 ctx.beginPath();ctx.arc(0,0,r*.21,0,tau);ctx.stroke()
 ctx.restore()
}
function shard(x,y,r,a){
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(r,r)
 ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(.41,-.09);ctx.lineTo(0,1);ctx.lineTo(-.41,-.09)
 ctx.closePath();ctx.fillStyle='#c083ff';ctx.fill()
 ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(0,1);ctx.lineTo(-.41,-.09);ctx.fillStyle='#e8faff';ctx.fill()
 ctx.restore()
}
function draw(t){
 if(!w||!h||scene<0)return
 ctx.clearRect(0,0,w,h)
 const tone=palette[scene]
 if(scene===0){
  for(const sign of [-1,1])light(w*.5+sign*h*.196,.34*h,95,'#ffb743',.18+.08*Math.sin(t*6+sign)+.034*Math.cos(t*17))
 }else if(scene===1){
  torch(.082*w,h*.396,t,1);torch(.92*w,h*.396,t+.8,.87)
 }else if(scene===2){
  gear(9,h*.36,68,t*.22,16);gear(81,h*.36-69,41,-t*.352,10)
  gear(w-14,h*.475,85,-t*.18,20)
  for(let i=0;i<(compact.matches?7:14);i++){
   const k=(i*.1234+t*.22)%1
   const x=i%2?7:w-18
   light(x+Math.sin(k*7+i)*16,h*(.58-k*.36),9+57*k,'#ebebff',.23*Math.sin(k*Math.PI))
  }
 }else if(scene===3){
  light(w*.3+w*.19*Math.sin(t*.43),h*.26,w*.7,'#4fc3ff',.29)
  light(w*.8,h*.43,w*.65,'#82fff2',.18+.046*Math.cos(t))
 }else if(scene>4){
  light(w*.35,h*.31,w*.61,tone,.26)
  light(w*.87,h*(.42+.03*Math.sin(t*.43)),w*.46,scene===7?'#ffc249':'#cdacf8',.16)
 }else{
  light(w*.5,h*.34,w*.67,'#682ef7',.38)
  ctx.strokeStyle='#daabff';ctx.globalAlpha=.22;ctx.lineWidth=1.3
  for(let n=0;n<3;n++){
   ctx.beginPath();ctx.ellipse(w*.5,h*.34,w*.47,w*.22,n*1.04+t*.09,0,tau);ctx.stroke()
  }
 }
 const count=(compact.matches?mobileParticles:particles)[scene]
 for(let i=0;i<count;i++){
  const n=i*15.719
  const k=(t*(.03+.013*(i%5))+n)%1
  const x=w*((i*.618034+.231)%1)+Math.sin(n+t*.87)*13
  const y=h*(scene===3?k:.89-k*.87)
  const r=.68+(i%6)*.24
  const a=Math.sin(Math.PI*k)*(.55+.27*Math.cos(n+t*2))
  ctx.globalAlpha=a
  if(scene===4){shard(x,y,r*5,t*.38+n);continue}
  if(scene===5){ctx.strokeStyle=tone;ctx.beginPath();ctx.arc(x,y,r*2,0,tau);ctx.stroke();continue}
  if(scene===8){
   ctx.save();ctx.translate(x,y);ctx.rotate(n+t*.5);ctx.fillStyle='#ffdf98'
   ctx.fillRect(-3,-4,r*4,r*5);ctx.restore();continue
  }
  if(!(i%5))light(x,y,r*5,tone,a*.63)
  ctx.globalAlpha=a
  ctx.fillStyle=i%3?tone:'#fffade';ctx.beginPath()
  ctx.ellipse(x,y,r,scene===0?r*1.7:r,0,0,tau);ctx.fill()
 }
}
function sleep(){
 clearTimeout(nap);clearTimeout(timer);cancelAnimationFrame(frame)
 nap=timer=frame=0
 document.documentElement.setAttribute('data-idle-paused','')
}
function tick(now){
 frame=0
 if(paused())return
 draw(now*.001)
 // Выравниваем частоту и на 60 Гц, и на 120 Гц. Между кадрами WebView не будим.
 const interval=1000/(compact.matches?12:22)
 if(now-nextTick>=interval)nextTick=now
 nextTick+=interval
 timer=setTimeout(()=>{timer=0;frame=requestAnimationFrame(tick)},Math.max(0,nextTick-performance.now()-5))
}
function wake(){
 if(paused())return
 document.documentElement.removeAttribute('data-idle-paused')
 clearTimeout(nap)
 nap=setTimeout(sleep,compact.matches?6000:15000)
 // Сон управляет и анимациями интерфейса. Для них не нужен кадр скрытого холста.
 if(!canvas.hidden&&!frame&&!timer){
  nextTick=performance.now()
  frame=requestAnimationFrame(tick)
 }
}
function refresh(){
 sleep()
 if(!canvas||scene<0)return
 resize()
 wake()
}
export function setPowerSaving(enabled){
 saving=enabled===true
 document.documentElement.toggleAttribute('data-power-saving',saving)
 document.dispatchEvent(new Event('spire-power'))
 if(canvas)refresh()
}
export function ambient(page,s){
 if(!canvas){
  overlay=document.getElementById('overlay')
  canvas=document.createElement('canvas')
  canvas.id='atmosphere';canvas.setAttribute('aria-hidden','true')
  document.getElementById('room').after(canvas)
  ctx=canvas.getContext('2d')
  if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe(canvas)
  else window.addEventListener('resize',resize)
  compact.addEventListener('change',refresh)
  reduced.addEventListener('change',refresh)
  new MutationObserver(refresh).observe(overlay,{attributes:true,attributeFilter:['class']})
  // Настройки открываются поверх боя вне #overlay. Наблюдаем только прямых детей сцены.
  new MutationObserver(changes=>{
   if(changes.some(change=>[...change.addedNodes,...change.removedNodes].some(el=>el.id==='mixer')))refresh()
  }).observe(document.getElementById('stage'),{childList:true})
  observeActivity(active=>{foreground=active;refresh()})
  for(const name of ['pointerdown','keydown','wheel'])
   document.addEventListener(name,wake,{passive:true,capture:true})
 }
 const act=['home','shop','rest','result','accessory'].includes(page)?0:s?.act||0
 const next=climates[s?.biomes?.[act-1]]||act
 const hidden=page!=='home'&&page!=='battle'
 if(scene!==next||canvas.hidden!==hidden){
  canvas.hidden=hidden
  scene=next
  document.getElementById('stage').dataset.climate=String(scene)
  document.getElementById('walls').dataset.climate=String(scene)
  refresh()
 }
 if(page!=='battle'||!s?.battle)return
 const hurt=actor=>actor.hp*4<=actor.maxHp
 document.getElementById('fighter')?.classList.toggle('idle-hurt',hurt(s))
 s.battle.enemies.forEach((e,i)=>{
  const foe=document.getElementById('foe'+i)
  if(!foe||!e.hp)return
  const intent=planFor(s,e)
  foe.classList.toggle('idle-air',floating.has(e.id)||!!ENEMIES[e.id]?.flying)
  foe.classList.toggle('idle-hurt',hurt(e))
  foe.classList.toggle('idle-windup',intent.type==='attack'&&intent.damage*intent.hits>=Math.min(s.hp+s.battle.block,Math.max(16,s.maxHp*.25)))
  foe.style.setProperty('--sway-offset',i?'-.85s':'-.17s')
 })
}
