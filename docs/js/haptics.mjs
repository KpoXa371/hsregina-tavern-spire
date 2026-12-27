// Один канал для жестов, боевых эффектов и уведомлений. В плотной серии
// ударов сохраняем только более важный отклик, не накапливая очередь.
const priority={selection:1,light:1,medium:2,heavy:3,warning:4,success:5}
const duration={selection:8,light:10,medium:19,heavy:34,warning:45,success:28}
export function createHaptics({enabled=()=>true,app=()=>globalThis.Telegram?.WebApp,
 device=()=>globalThis.navigator,clock=()=>performance.now(),later=setTimeout,cancel=clearTimeout}={}){
 let last=-Infinity,previous=0,pending=null,timer
 function stop(){
  if(timer!==undefined)cancel(timer)
  timer=undefined;pending=null
 }
 function send(level){
  const tg=app(),api=tg?.HapticFeedback
  if(api&&(!tg.isVersionAtLeast||tg.isVersionAtLeast('6.1'))){
   if(level==='selection'&&api.selectionChanged)return api.selectionChanged()
   if((level==='success'||level==='warning')&&api.notificationOccurred)return api.notificationOccurred(level)
   if(api.impactOccurred)return api.impactOccurred(level==='selection'?'light':priority[level]>3?'heavy':level)
  }
  const nav=device()
  if(nav?.userActivation?.hasBeenActive)nav.vibrate?.(duration[level])
 }
 function buzz(level='selection'){
  if(!enabled()){stop();return}
  if(!Object.hasOwn(priority,level))return
  const now=clock(),remaining=70-(now-last)
  if(remaining>0){
   if(priority[level]>Math.max(previous,priority[pending]||0)){
    pending=level
    timer??=later(()=>{const next=pending;timer=undefined;pending=null;buzz(next)},Math.ceil(remaining))
   }
   return
  }
  if(pending&&priority[pending]>priority[level])level=pending
  stop()
  last=now;previous=priority[level]
  try{send(level)}catch{/* Устройство может запрещать тактильный отклик. */}
 }
 buzz.stop=stop
 return buzz
}

export function heavyImpact({type,value,hp,finisher}){
 return !!finisher||type==='shield'||type==='triplet'||
  value>=22&&(type==='damage'||type==='lightning'||type==='poison'&&hp!=null)
}

export function combatPulse(event){
 switch(event.type){
  case 'triplet':return 'success'
  case 'salvo':case 'detonate':return 'heavy'
  case 'rattle':case 'drone':return 'medium'
  case 'damage':if(event.target==='hero'&&event.value>=15)return 'warning'
 }
 if(heavyImpact(event))return 'heavy'
}
