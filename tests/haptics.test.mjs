import test from 'node:test'
import assert from 'node:assert/strict'
import {createHaptics,combatPulse} from '../docs/js/haptics.mjs'

function setup(){
 let now=0,task=null,on=true
 const log=[]
 const api={
  selectionChanged:()=>log.push(['selection',now]),
  impactOccurred:strength=>log.push([strength,now]),
  notificationOccurred:kind=>log.push([kind,now])
 }
 const pulse=createHaptics({enabled:()=>on,app:()=>({HapticFeedback:api}),clock:()=>now,
  later:(f,ms)=>{task={f,due:now+ms};return 1},cancel:()=>task=null})
 function advance(ms){
  now+=ms
  if(task&&now>=task.due){const {f}=task;task=null;f()}
 }
 return {log,pulse,advance,off:()=>on=false}
}
test('Вибрация · жесты, удары и особые уведомления используют разные методы Telegram',()=>{
 const {log,pulse,advance}=setup()
 for(const k of ['selection','light','medium','heavy','warning','success']){
  pulse(k);advance(70)
 }
 assert.deepEqual(log,[['selection',0],['light',70],['medium',140],['heavy',210],['warning',280],['success',350]])
})
test('За 70 мс проходит один отклик, важное уведомление не теряется в потоке ударов',()=>{
 const {log,pulse,advance,off}=setup()
 pulse()
 for(let n=0;n<40;n++)pulse('medium')
 advance(30);pulse('warning');pulse('success');advance(39)
 assert.equal(log.length,1)
 advance(1)
 assert.deepEqual(log,[['selection',0],['success',70]])
 advance(80);pulse('light');pulse('heavy');off()
 advance(90)
 for(const k of ['selection','light','medium','heavy','warning','success']){pulse(k);advance(90)}
 assert.deepEqual(log.at(-1),['light',150])
 assert.equal(log.length,3)
})
test('Нет SDK, старый Telegram и отключённое устройство не мешают игре',()=>{
 const calls=[]
 const device=()=>({userActivation:{hasBeenActive:true},vibrate:n=>calls.push(n)})
 const app=()=>({isVersionAtLeast:()=>false,HapticFeedback:{impactOccurred:()=>calls.push('sdk')}})
 createHaptics({app,device})('medium')
 createHaptics({app:()=>null,device})('light')
 createHaptics({app:()=>null,device,enabled:()=>false})('heavy')
 createHaptics({app:()=>null,device:()=>null})('warning')
 createHaptics({app:()=>{throw Error('SDK unavailable')}})('selection')
 createHaptics({app:()=>({HapticFeedback:{impactOccurred(){throw Error('unsupported')}}})})('success')
 assert.deepEqual(calls,[19,10])
})
test('Особые боевые сигналы отличают Хрипы, дронов, залп, бочки, Триплет и потерю ХП',()=>{
 for(const [type,level] of Object.entries({rattle:'medium',drone:'medium',salvo:'heavy',detonate:'heavy',triplet:'success'})){
  assert.equal(combatPulse({type}),level)
 }
 assert.equal(combatPulse({type:'damage',target:'hero',value:15}),'warning')
 assert.equal(combatPulse({type:'damage',target:0,value:21}),undefined)
 assert.equal(combatPulse({type:'block',target:'hero',value:-25}),undefined)
})
test('Сильный удар совпадает с потерей щита, уроном от 22 или добиванием',()=>{
 for(const type of ['damage','lightning']){
  assert.equal(combatPulse({type,target:0,value:22}),'heavy')
 }
 assert.equal(combatPulse({type:'poison',value:22}),undefined)
 assert.equal(combatPulse({type:'poison',value:22,hp:3}),'heavy')
 assert.equal(combatPulse({type:'damage',target:'hero',value:22}),'warning')
 assert.equal(combatPulse({type:'divine'}),undefined)
 assert.equal(combatPulse({type:'shield'}),'heavy')
 assert.equal(combatPulse({type:'death'}),undefined)
 assert.equal(combatPulse({type:'death',finisher:true}),'heavy')
})
