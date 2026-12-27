// Только состояние интерфейса. Из сохранения можно сразу играть и завершать ход.
export function turnGuard(disable,schedule=setTimeout,cancel=clearTimeout){
 let lock=null
 const blocked=b=>!!b&&lock?.battle===b&&lock.turn===b.turn
 function release(){
  if(!lock)return
  if(lock.timer!=null)cancel(lock.timer)
  lock=null
  disable(false)
 }
 return {
  blocked,
  // Вызывается только после успешного act. Осмотр или выбор карты ничего не меняет.
  applied(type,b){
   if(type==='play'||type==='potion'||!b)return release()
   if(type!=='end')return
   release()
   lock={battle:b,turn:b.turn}
   disable(true)
  },
  // Отсчёт начинается с возвращения управления, сколько бы ни длился ход врагов.
  returned(b){
   if(!blocked(b)||lock.timer!=null)return
   const current=lock
   current.timer=schedule(()=>{if(current===lock)release()},900)
  }
 }
}

// Касание может закончиться уже после замены экрана. Запоминаем указатель,
// а не DOM-узел и не время нажатия. В старых WebView click бывает MouseEvent.
export function busyPresses(){
 const held=new Set()
 let released=null
 return {
  down(e,ignore){
   released=null
   if(ignore)held.add(e.pointerId)
   else held.delete(e.pointerId)
  },
  up(e){
   released=held.delete(e.pointerId)?e.pointerId:null
  },
  cancel(e){
   held.delete(e.pointerId)
   if(e.pointerId===released)released=null
  },
  consume(e){
   const id=e.pointerId>0?e.pointerId:e.detail?released:null
   if(id==null||!held.delete(id)&&released!==id)return false
   if(id===released)released=null
   return true
  }
 }
}
