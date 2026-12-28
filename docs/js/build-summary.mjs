import {builds} from './arsenal.mjs'
import {draftWeights,startingSlots} from './draft.mjs'
import {cardBranches,heroBuilds,relicBranches} from './synergy.mjs'
import {form} from './words.mjs'

// Вес влияет на выбор наград. На экране считаем сами карты, включая
// именные стартовые. Одна гибридная карта входит в каждую подходящую ветку.
export function buildSummary(s){
  const {active}=draftWeights(s)
  const starts=startingSlots(s)
  const counts=Object.fromEntries(heroBuilds[s.hero].map(key=>[key,{cards:0,relics:0}]))
  let picked=0
  s.deck.forEach(({id},index)=>{
    const keys=cardBranches(id,s.hero)
    if(keys.length&&starts[index]!==id)picked++
    for(const key of keys)counts[key].cards++
  })
  for(const id of new Set(s.relics)){
    for(const key of relicBranches(id,s.hero))counts[key].relics++
  }
  return {active,counts,forming:!active.length||picked<2}
}

function tally({cards,relics},prefix=''){
  const label=cards+' '+form(cards,'карта','карты','карт')
  const gear=relics?' · '+relics+' '+form(relics,'реликвия','реликвии','реликвий'):''
  return '<span class="build-tally">'+prefix+label+gear+'</span>'
}

const badge=(primary=false)=>'<span class="synergy-badge build-match">✦ '+(primary?'Ваш текущий билд':'В ваш билд')+'</span>'

export const buildName=key=>typeof builds[key]==='string'?builds[key]:''

export function relicCategory(r){
  const name=buildName(r.build)
  if(name)return name
  if(r.tier==='small'||r.tier==='large')return 'Универсальный аксессуар'
  return r.tier==='boss'?'Артефакт босса':'Общая реликвия'
}

export function specialization(summary,paths){
  const {active,counts,forming}=summary
  const ordered=[...active.filter(k=>paths.includes(k)),...paths.filter(k=>!active.includes(k))]
  const hint=forming?'<p class="build-hint">Сборка ещё формируется — выберите направление, которое хотите развивать.</p>':''
  const rows=ordered.filter(key=>buildName(key)&&counts[key]).map(key=>{
    const rank=active.indexOf(key)
    const style=rank===0?'build-primary':rank===1?'build-secondary':''
    const match=rank<0?'':badge(rank===0)
    return {key,style,match,tally:tally(counts[key],'У вас ')}
  })
  return {hint,rows}
}

export function accessoryMatch(summary,key){
  if(!buildName(key)||!summary.active.includes(key)||!summary.counts[key])return ''
  const {cards}=summary.counts[key]
  return '<span class="accessory-match">'+badge()+
    '<span class="build-tally">В колоде '+cards+' '+form(cards,'карта','карты','карт')+'</span></span>'
}

export function deckBuild({active,counts}){
  const keys=active.filter(key=>buildName(key)&&counts[key])
  const body=keys.length?keys.map(key=>
    `<button data-a="previewBuild:${key}" class="deck-branch"><span class="grow"><b>${buildName(key)}</b>${tally(counts[key])}</span><span aria-hidden="true">›</span></button>`
  ).join(''):'<p>Сборка пока смешанная — возьмите ещё пару карт одного направления.</p>'
  return '<section class="deck-build"><h3>Текущая сборка</h3>'+body+'</section>'
}
