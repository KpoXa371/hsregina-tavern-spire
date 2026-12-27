import test from 'node:test'
import assert from 'node:assert/strict'
import {busyPresses,turnGuard} from '../docs/js/turn-guard.mjs'

function fixture(){
 const changes=[],pending=new Map()
 let now=0
 const guard=turnGuard(value=>changes.push(value),(fn,ms)=>{
  pending.set(fn,now+ms)
  return fn
 },fn=>pending.delete(fn))
 function tick(ms){
  now+=ms
  for(const [fn,time] of pending)if(time<=now)fn()
 }
 return {guard,tick,changes,pending}
}

test('Конец хода · 900 мс считаются с возврата управления, а не с начала хода врагов',()=>{
 const {guard,tick,changes}=fixture(),battle={turn:1}
 assert(!guard.blocked(battle))
 battle.turn++
 guard.applied('end',battle)
 tick(4000)
 assert(guard.blocked(battle))
 assert(!guard.blocked({turn:2}),'Другой бой свободен')
 guard.returned(battle)
 tick(620)
 guard.returned(battle)
 guard.applied('discardPotion',battle)
 tick(279)
 assert(guard.blocked(battle))
 tick(1)
 assert(!guard.blocked(battle))
 assert.deepEqual(changes,[true,false])
})

test('Карта и зелье снимают защиту досрочно. Старый таймер не открывает следующий раунд',()=>{
 for(const type of ['play','potion']){
  const {guard,pending}=fixture(),battle={turn:2}
  guard.applied('end',battle)
  guard.returned(battle)
  const [delayed]=pending.keys()
  guard.applied(type,battle)
  assert(!guard.blocked(battle))
  assert.equal(pending.size,0)
  battle.turn++
  guard.applied('end',battle)
  delayed()
  assert(guard.blocked(battle))
  guard.applied('surrender',null)
  assert(!guard.blocked(battle))
 }
})

test('Ускоряющий тап поглощается при отпускании после смены разметки и истечения защиты',()=>{
 const {guard,tick}=fixture(),battle={turn:2}
 const presses=busyPresses(),touch={pointerId:8,detail:1}
 guard.applied('end',battle)
 presses.down(touch,true)
 guard.returned(battle)
 tick(3000)
 assert(!guard.blocked(battle))
 presses.up(touch)
 assert(presses.consume({...touch,target:{}}))
 presses.down(touch,false)
 presses.up(touch)
 assert(!presses.consume(touch))
})

test('Старый WebView без pointerId в click, отменённый жест, смена указателя и клавиатура',()=>{
 const presses=busyPresses(),touch={pointerId:3},next={pointerId:5}
 presses.down(touch,true)
 presses.up(touch)
 assert(!presses.consume({detail:0,pointerId:-1}))
 assert(presses.consume({detail:1}))
 presses.down(touch,true)
 presses.cancel(touch)
 assert(!presses.consume(touch))
 presses.down(touch,true)
 presses.down(next,false)
 presses.up(next)
 assert(!presses.consume(next))
 presses.up(touch)
 assert(presses.consume(touch))
 presses.down(touch,true)
 presses.up(touch)
 // Некоторые WebView не отправляют click после preventDefault на pointerdown.
 presses.down(next,false)
 presses.up(next)
 assert(!presses.consume({detail:1}))
})
