// Запуск из корня проекта: node tests/card_probe.mjs .tmp/v53/cardsAfter.json
// В каждой тройке боёв меняется только карта на одном месте колоды.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {act,createRun,makeMap,HEROES,CARDS,pool} from '../docs/js/engine.mjs'
import {CLASSIC} from '../docs/js/biomes.mjs'
import {heroBuilds,cardBranches} from '../docs/js/synergy.mjs'
import {decide} from './simulate_balance.mjs'

const heroes=Object.keys(HEROES)
const turns=3
const tiers=['common','rare','epic','legendary']
const available=hero=>tiers.flatMap(tier=>pool({hero,unlocks:[hero]},tier))
const isStrike=card=>CARDS[card.id].basic&&CARDS[card.id].type==='attack'
const health=b=>b.enemies.reduce((sum,e)=>sum+e.hp,0)
const enter=s=>act(s,{type:'node',id:s.probeNode})

function prepare(hero,{seed,chapter,type}){
 const s=createRun({hero,seed,date:'2026-12-27',runId:'probe',unlocks:[hero]})
 s.potions=[]
 // Только для парного сравнения с v5.2 фиксируем её 21 встречу.
 // Сохраняем современную силу врагов и не переносим босса из случайной первой карты.
 s.biomes=[...CLASSIC]
 s.map=[]
 s.act=chapter
 makeMap(s)
 const node=s.map.find(v=>v.y===(type==='boss'?15:8))
 node.type=type
 s.path=[s.map.find(n=>n.next.includes(node.id)).id]
 s.totalFloor=15*(chapter-1)+node.y-1
 s.floor=node.y-1
 s.probeNode=node.id
 return s
}

// Сид выбирается исключительно по размеру группы, до измерения урона.
// Во всех классах состав совпадает. Запоминаем его для сравнения версий.
function scenarios(){
 const scenes=[]
 for(const chapter of [1,2,3])for(const type of ['fight','elite','boss']){
  for(const size of type==='boss'?[1]:[1,2,3]){
   for(let i=0;;i++){
    assert(i<500)
    const seed=['probe',chapter,type,size,i].join('-')
    const scene={seed,chapter,type}
    const s=prepare(heroes[0],scene)
    enter(s)
    if(s.battle.enemies.length!==size)continue
    scenes.push({...scene,enemies:s.battle.enemies.map(e=>e.id)})
    break
   }
  }
 }
 return scenes
}

function support(hero,card,cards,i){
 const links=cardBranches(card.id,hero)
 const keys=links.length?links:heroBuilds[hero]
 const key=keys[i%keys.length]
 const others=cards.filter(c=>c.id!==card.id&&cardBranches(c.id,hero).includes(key))
 assert(others.length>=3,key)
 return Array.from({length:3},(_,j)=>({id:others[(i+j)%others.length].id,gold:j===0}))
}

// Вычисляем место обычной Атаки в первой руке. Если её нет, меняем порядок
// двух карт до входа в комнату сразу во всех трёх вариантах. Так движок сам
// учитывает стартовые эффекты карты и наличие её ветки в колоде.
function placement(s){
 const state=structuredClone(s)
 enter(state)
 const hand=state.battle.hand
 const strike=hand.find(isStrike)
 if(strike)return strike.uid
 const index=hand[0].uid,from=s.deck.findIndex(isStrike)
 ;[s.deck[index],s.deck[from]]=[s.deck[from],s.deck[index]]
 return index
}

function play(s,slot,scene,card){
 if(card)s.deck[slot]=card
 enter(s)
 const b=s.battle
 assert.deepEqual(b.enemies.map(e=>e.id),scene.enemies)
 const tested=b.hand.find(c=>c.uid===slot)
 assert.equal(tested.id,s.deck[slot].id)
 assert.equal(tested.gold,s.deck[slot].gold)
 const initial=health(b)-s.hp
 let used=false,hp=s.hp
 while(s.phase==='battle'&&b.turn<=turns){
  const a=decide(s)
  if(a.type==='play'&&b.hand[a.index].uid===slot)used=true
  const fx=act(s,a)
  // Лечение от награды за бой не относится к действию карты.
  hp=fx.find(f=>f.type==='cleared')?.hp??s.hp
 }
 return {score:initial-health(b)+hp,used,dead:hp===0}
}

const counters=()=>({n:0,regular:0,star:0,used:0,usedStar:0,deadControl:0,dead:0,deadStar:0,better:0,worse:0})
function record(t,base,normal,star){
 t.n++
 t.regular+=normal.score-base.score
 t.star+=star.score-base.score
 t.used+=Number(normal.used)
 t.usedStar+=Number(star.used)
 t.deadControl+=Number(base.dead)
 t.dead+=Number(normal.dead)
 t.deadStar+=Number(star.dead)
 t.better+=Number(star.score>normal.score)
 t.worse+=Number(star.score<normal.score)
}

export function probeCards(){
 const scenes=scenarios(),result={}
 let comparisons=0
 for(const hero of heroes){
  const cards=available(hero)
  for(const [i,scene] of scenes.entries()){
   const pattern=prepare(hero,scene)
   for(const c of cards){
    const rows=result[c.id]??={cost:c.cost,better:c.better,rarity:c.rarity,starter:counters(),theme:counters()}
    for(const mode of ['starter','theme']){
     const s=structuredClone(pattern)
     if(mode==='theme')s.deck.push(...support(hero,c,cards,i))
     const slot=placement(s)
     assert(isStrike(s.deck[slot]))
     const base=play(structuredClone(s),slot,scene)
     const normal=play(structuredClone(s),slot,scene,{id:c.id,gold:false})
     const star=play(s,slot,scene,{id:c.id,gold:true})
     record(rows[mode],base,normal,star)
     comparisons++
    }
   }
  }
 }
 return {turns,scenes,comparisons,cards:result}
}

if(import.meta.url===pathToFileURL(process.argv[1]||'.').href){
 const data=probeCards()
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(data))
 else console.log(JSON.stringify(data))
}
