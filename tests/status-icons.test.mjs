import test from 'node:test'
import assert from 'node:assert/strict'
import {icon} from '../docs/js/art.mjs'
import {act,available,createRun,CARDS,ENEMIES,POTIONS,STATUS} from '../docs/js/engine.mjs'
import {enemyStatuses,readyEnemy} from '../docs/js/foes.mjs'
import {facetIds} from '../docs/js/archon.mjs'
import {murlocTerms} from '../docs/js/murloc.mjs'
import {terms} from '../docs/js/glossary.mjs'

// В STATUS есть и разовые действия. Проверяем эффекты, которые остаются у участников боя.
function battleStatuses(){
 const ids=new Set(['bleed',...enemyStatuses.map(([id])=>id)])
 const collect=st=>Object.keys(st).forEach(id=>ids.add(id))
 for(const def of Object.values(ENEMIES)){
  for(const facet of def.id==='archon'?facetIds:[undefined]){
   const e={id:def.id,phase:1,step:0,status:{},facet}
   readyEnemy(e,def)
   collect(e.status)
   if(def.phaseTraits)collect(def.phaseTraits)
  }
 }
 for(const pool of [CARDS,POTIONS]){
  for(const {hero,id} of Object.values(pool)){
   const s=createRun({runId:'icons',date:'2026-12-26',seed:'workbench',hero:hero==='all'?'keeper':hero})
   act(s,{type:'node',id:available(s)[0].id})
   const b=s.battle
   b.enemies=[{id:'goblin',hp:5000,maxHp:5000,block:0,status:{},step:0,phase:1,scale:1}]
   if(pool===CARDS){
    b.hand.unshift({id,uid:b.nextUid++})
    b.energy=15
    act(s,{type:'play',index:0,target:0})
   }else{
    s.potions=[id]
    act(s,{type:'potion',index:0,target:0})
   }
   collect(b.status)
   for(const e of b.enemies)collect(e.status)
  }
 }
 return ids
}

// Сравниваем контуры без цвета, атрибутов оформления и различий в пробелах.
function shape(id){
 const svg=icon(id)
 assert.match(svg,/^<svg\b[^>]*viewBox="0 0 24 24"[^>]*>.+<\/svg>$/,id)
 assert.doesNotMatch(svg,/undefined|NaN|Infinity/,id)
 const paths=[...svg.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)].map(([,d])=>d.trim().replace(/[\s,]+/g,' ').replace(/ *([a-z]) */gi,'$1'))
 assert(paths.length&&paths.every(d=>/^[Mm][\d. -]+[A-Za-z]/.test(d)),id)
 return paths.sort().join('|')
}

const active=battleStatuses()
// Механики с отдельными счётчиками и подсказками тоже имеют собственный значок.
for(const id of [...murlocTerms.map(([id])=>id),'forms','shift','breath'])active.add(id)
for(const id of Object.keys(STATUS))if(STATUS[id].tone)active.add(id)

test('У боевых меток есть цвет, а в подсказках и под шкалой здоровья совпадают значки',()=>{
 for(const id of active){
  assert.ok(STATUS[id]?.tone,id)
  assert.equal(terms[id].icon,id,id)
 }
 assert.notEqual(STATUS.poison.tone,STATUS.corrosion.tone)
 for(const [id] of murlocTerms)assert.equal(STATUS[id].tone,'tide',id)
})

test('У статусов героя, врагов и Граней Архонта разные значки без запасной звезды',()=>{
 const ids=new Set([...active,...facetIds])
 const designs=new Map([[shape('unknown'),'unknown']])
 const duplicates=[]
 for(const id of ids){
  const path=shape(id)
  if(designs.has(path))duplicates.push([id,designs.get(path)])
  else designs.set(path,id)
 }
 assert.deepEqual(duplicates,[])
})
