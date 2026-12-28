import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,CARDS,RELICS,draftWeights} from '../docs/js/engine.mjs'
import {builds} from '../docs/js/content.mjs'
import {heroBuildTips} from '../docs/js/hero-guide.mjs'
import {cardBranches,heroBuilds} from '../docs/js/synergy.mjs'
import {buildSummary,specialization,relicCategory,accessoryMatch,deckBuild} from '../docs/js/build-summary.mjs'

const run=(hero='keeper')=>createRun({hero,seed:'build-424',date:'2026-12-27',runId:'build-424'})
const paths=['ward','tavern','bastion','rush']

test('У всех 158 реликвий есть категория, в том числе у 58 аксессуаров',()=>{
  const all=Object.values(RELICS)
  const accessories=all.filter(r=>r.tier==='small'||r.tier==='large')
  assert.equal(all.length,158)
  assert.equal(accessories.length,58)
  assert.deepEqual(accessories.filter(r=>!r.build).map(r=>r.id).sort(),['ashTinder','glassSpur','pageTab','spareWheel'])
  const summary=buildSummary(run())
  for(const r of all){
    const category=relicCategory(r)
    const fallback=accessories.includes(r)?'Универсальный аксессуар':r.tier==='boss'?'Артефакт босса':'Общая реликвия'
    assert.equal(category,r.build?builds[r.build]:fallback,r.id)
    assert.doesNotMatch(category,/undefined|null/,r.id)
    if(!r.build)assert.equal(accessoryMatch(summary,r.build),'',r.id)
  }
})

test('Пустое или неизвестное направление не создаёт подпись сборки или значок совпадения',()=>{
  for(const key of [null,undefined,'unknown','constructor']){
    const summary={active:[key],counts:{}}
    assert.equal(relicCategory({tier:'small',build:key}),'Универсальный аксессуар')
    assert.equal(accessoryMatch(summary,key),'')
    assert.deepEqual(specialization(summary,[key]).rows,[])
    assert.doesNotMatch(deckBuild(summary),/undefined|null|previewBuild:/)
  }
})

test('На старте видны именные карты и нулевые счётчики, базовые карты не задают направление',()=>{
  const s=run()
  delete s.starterSlots // Сохранение до появления отметок стартовой колоды.
  const start=buildSummary(s)
  assert.deepEqual(start.counts,{
    bastion:{cards:1,relics:0},ward:{cards:0,relics:0},
    rush:{cards:0,relics:0},tavern:{cards:0,relics:0},regulars:{cards:0,relics:0}
  })
  s.deck.push({id:'tapUp',gold:true})
  const summary=buildSummary(s)
  const {rows,hint}=specialization(summary,paths)
  assert.deepEqual(summary.active,[])
  assert.match(hint,/Сборка ещё формируется/)
  assert.deepEqual(rows.map(row=>row.key),paths)
  assert.ok(rows.every(row=>!row.match&&!row.style))
  assert.match(rows[0].tally,/0 карт/)
  assert.match(rows[1].tally,/1 карта/)
  assert.equal(accessoryMatch(summary,'tavern'),'')
  assert.match(deckBuild(summary),/Сборка пока смешанная/)
  assert.doesNotMatch(deckBuild(summary),/previewBuild:/)
  assert.ok(!s.starterSlots)
})

test('У гибрида две ведущие ветки идут первыми. Копии, ★ и Триплеты считаются по одной карте',()=>{
  const s=run()
  s.deck.push({id:'gilt'},{id:'gilt',gold:true},{id:'goldleaf',triplet:true},{id:'fortune'},
              {id:'tapUp'},{id:'highTable'})
  s.relics.push('tripleStamp','tripleStamp')
  s.obtainedRelics.push('tripleStamp','moon','quill') // Именно сейчас у игрока только печать.
  const before=structuredClone(s)
  const options=Object.freeze([...paths])
  const summary=buildSummary(s)
  assert.deepEqual(summary.active,['rush','tavern'])
  assert.deepEqual(summary.active,draftWeights(s).active)
  assert.deepEqual(summary.counts.rush,{cards:4,relics:1})
  assert.deepEqual(summary.counts.bastion,{cards:1,relics:0})
  assert.deepEqual(summary.counts.tavern,{cards:2,relics:0})
  const {rows,hint}=specialization(summary,options)
  assert.equal(hint,'')
  assert.deepEqual(rows.map(row=>row.key),['rush','tavern','ward','bastion'])
  assert.deepEqual(rows.map(row=>row.style),['build-primary','build-secondary','',''])
  assert.match(rows[0].match,/✦ Ваш текущий билд/)
  assert.match(rows[0].tally,/4 карты · 1 реликвия/)
  assert.match(rows[1].match,/✦ В ваш билд/)
  assert.ok(rows.slice(2).every(row=>!row.match))
  const stamp=accessoryMatch(summary,RELICS.stamp.build)
  assert.match(stamp,/✦ В ваш билд/)
  assert.match(stamp,/В колоде 4 карты/)
  assert.match(accessoryMatch(summary,'tavern'),/В колоде 2 карты/)
  assert.equal(accessoryMatch(summary,'bastion'),'')
  const deck=deckBuild(summary)
  assert.match(deck,/Текущая сборка/)
  assert.deepEqual(deck.match(/previewBuild:\w+/g),['previewBuild:rush','previewBuild:tavern'])
  assert.match(deck,/4 карты · 1 реликвия/)
  assert.match(deck,/2 карты/)
  assert.deepEqual(s,before)
})

test('Карта и реликвия с несколькими синергиями засчитываются в каждую подходящую ветку',()=>{
  const s=run()
  s.deck.push({id:'crown'})
  const result=buildSummary(s)
  assert.equal(result.counts.ward.cards,1)
  assert.equal(result.counts.rush.cards,1)
  assert.ok(result.forming)
  const pirate=run('pirate')
  pirate.relics.push('brassFuse')
  const {counts}=buildSummary(pirate)
  assert.equal(counts.flagship.relics,1)
  assert.equal(counts.broadside.relics,1)
  assert.equal(counts.boarding.relics,0)
})

test('Профильные реликвии сами поддерживают ветку, но при малом числе выбранных карт остаётся подсказка',()=>{
  const s=run()
  s.relics.push('moon','needle')
  const summary=buildSummary(s)
  assert.deepEqual(summary.active,['bastion'])
  const {rows,hint}=specialization(summary,paths)
  assert.match(rows[0].tally,/1 карта · 2 реликвии/)
  assert.match(hint,/Сборка ещё формируется/)
  assert.match(deckBuild(summary),/previewBuild:bastion/)
})

test('Для каждой из 40 веток подсказки события, аксессуара и колоды согласованы с выдачей наград',()=>{
  assert.equal(Object.values(heroBuilds).flat().length,40)
  for(const [hero,keys] of Object.entries(heroBuilds)){
    const initial=buildSummary(run(hero))
    assert.deepEqual(initial.active,[],hero)
    for(const key of keys){
      const s=run(hero)
      const card=Object.values(CARDS).find(c=>c.hero===hero&&c.build===key&&!c.token&&!c.unlock&&cardBranches(c.id,hero).length===1)
      assert.ok(card,key)
      s.deck.push({id:card.id},{id:card.id})
      const summary=buildSummary(s)
      assert.deepEqual(summary.active,draftWeights(s).active,key)
      assert.deepEqual(summary.active,[key])
      assert.equal(summary.counts[key].cards,initial.counts[key].cards+2,key)
      const {rows,hint}=specialization(summary,keys)
      assert.equal(hint,'',key)
      assert.equal(rows[0].key,key)
      assert.equal(rows.filter(row=>row.match).length,1,key)
      assert.match(accessoryMatch(summary,key),/✦ В ваш билд/,key)
      const deck=deckBuild(summary)
      assert.ok(deck.includes('previewBuild:'+key+'"'),key)
      assert.ok(deck.includes(builds[key])&&heroBuildTips[key]?.trim(),key)
    }
  }
})
