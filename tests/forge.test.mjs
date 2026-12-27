import test from 'node:test'
import assert from 'node:assert/strict'
import {workbench,rushForge} from '../docs/js/travel.mjs'
import {createRun,act,available,cardInfo} from '../docs/js/engine.mjs'

function campfire(){
 const s=createRun({hero:'keeper',seed:'forge',date:'2026-12-27',runId:'forge'})
 s.path=['a1f1x0','a1f2x0']
 s.history=s.path.map(id=>({id,type:s.map.find(n=>n.id===id).type}))
 s.floor=s.totalFloor=2
 act(s,{type:'node',id:available(s).find(n=>n.type==='rest').id})
 assert.equal(s.phase,'rest')
 return s
}

test('Привал показывает обе версии без изменения колоды и сохраняет именно обещанное улучшение',()=>{
 const s=campfire(),index=s.deck.findIndex(c=>c.id==='toast')
 const before=structuredClone(s)
 const original=cardInfo(s.deck[index])
 const preview=cardInfo({...s.deck[index],gold:true})
 assert.deepEqual(s,before)
 assert.deepEqual([original.cost,original.desc],[2,'+7 Блока. +1 Силы.'])
 assert.deepEqual([preview.cost,preview.desc],[1,'+12 Блока. +2 Силы.'])
 act(s,{type:'forge',index})
 const saved=JSON.parse(JSON.stringify(s))
 assert.equal(saved.phase,'map')
 assert.deepEqual([saved.hp,saved.gold,saved.path],[before.hp,before.gold,before.path])
 before.deck[index].gold=true
 assert.deepEqual(saved.deck,before.deck)
 assert.deepEqual(cardInfo(saved.deck[index]),preview)
 assert.throws(()=>act(saved,{type:'forge',index}))
})

test('У одинаковых карт куется только выбранная копия, повторная ковка ★ недоступна',()=>{
 const s=campfire()
 assert.equal(s.deck[0].id,s.deck[1].id)
 act(s,{type:'forge',index:1})
 assert.equal(s.deck[0].gold,false)
 assert.equal(s.deck[1].gold,true)
 const next=campfire()
 next.deck=s.deck
 const before=structuredClone(next.deck)
 assert.throws(()=>act(next,{type:'forge',index:1}),/Выберите обычную карту/)
 assert.equal(next.phase,'rest')
 assert.deepEqual(next.deck,before)
})

test('Три стороны ковки синхронны со звуком, пропуск сразу показывает ★ и отменяет оставшиеся удары',async t=>{
 let time=0,tick,watcher
 const rect={x:0,y:0,left:0,top:0,width:390,height:844}
 const node=()=>({style:{},dataset:{},classList:{add(){}},getBoundingClientRect:()=>rect,
  offsetHeight:310,offsetTop:230,focus(){this.focused=true},append(){},remove(){this.removed=true},
  setAttribute(){},removeAttribute(){},getContext:()=>null})
 const stage=node(),nodes={}
 const element={...node(),querySelector:key=>nodes[key]??=node()}
 const reset=()=>{
  for(const key of Object.keys(nodes))delete nodes[key]
  nodes['.forge-actions']={...node(),offsetTop:766}
  nodes['.forge-continue']={...node(),hidden:true}
  element.removed=false
 }
 reset()
 const globals={document:{querySelector:()=>stage,createElement:()=>element,documentElement:{hasAttribute:()=>false}},
  CloseWatcher:class{constructor(){watcher=this}destroy(){this.destroyed=true}},
  Element:class{animate(){}},matchMedia:()=>({matches:false}),devicePixelRatio:1,
  requestAnimationFrame:cb=>(tick=cb,1),cancelAnimationFrame:()=>{tick=null},performance:{now:()=>time}}
 for(const [key,value] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{configurable:true,value})
  t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key])
 }
 const sounds=[],pulses=[],stops=[]
 const start=()=>workbench('Карта','Карта ★',(name,cue)=>{
  assert.equal(name,'forge')
  sounds.push(cue);return ()=>stops.push(cue)
 },power=>pulses.push(power))
 const frame=ms=>{time=ms;const cb=tick;tick=null;cb()}
 const pointer=()=>element.onpointerdown({button:0,isPrimary:true})
 const click=(detail=1)=>element.onclick({detail,stopPropagation(){}})
 const waiting=async()=>{
  await Promise.resolve()
  assert.equal(element.removed,false,'Только явное подтверждение снимает сцену')
  assert.equal(nodes['.forge-continue'].hidden,false)
  assert.equal(nodes['.forge-continue'].focused,true)
  assert.equal(nodes.small.hidden,true)
  assert.equal(nodes.canvas.removed,true)
  assert.equal(tick,null,'В ожидании нет цикла отрисовки')
 }
 assert.equal(rushForge(),false)
 const full=start()
 assert.equal(nodes['.forge-continue'].hidden,true)
 frame(214);assert.deepEqual(sounds,[])
 frame(215);assert.deepEqual(sounds,['right'])
 frame(526);assert.deepEqual(sounds,['right','left'])
 assert.match(nodes['.way-hammer'].style.transform,/scaleX\(-1\)/)
 frame(856);assert.deepEqual(sounds,['right','left','center'])
 frame(1020);assert.match(nodes['.forge-raw'].style.clipPath,/^polygon/)
 frame(1250);assert.deepEqual(sounds,['right','left','center','gold'])
 assert.deepEqual(pulses,['medium','medium','heavy','success'])
 assert.equal(nodes['.forge-title'].textContent,'Улучшено!')
 frame(1990)
 await waiting()
 time+=60000
 await waiting()
 assert.equal(rushForge(),true)
 await full
 assert.equal(element.removed,true)
 assert.equal(rushForge(),false)
 sounds.length=pulses.length=stops.length=0
 reset()
 const cut=start()
 frame(time+240)
 pointer()
 click(0) // В некоторых WebView синтетический click не содержит счётчика касаний.
 await waiting()
 assert.equal(nodes['.forge-result'].style.opacity,1)
 assert.equal(nodes['.forge-raw'].style.opacity,0)
 pointer()
 click()
 await cut
 assert.equal(element.removed,true)
 assert.deepEqual(sounds,['right'])
 assert.deepEqual(pulses,['medium'])
 assert.deepEqual(stops,['right'])
 assert.equal(rushForge(),false)
 reset()
 const back=start()
 assert.equal(rushForge(),true)
 await waiting()
 watcher.onclose()
 await back
 assert.equal(watcher.destroyed,true)
 assert.equal(rushForge(),false)
})
