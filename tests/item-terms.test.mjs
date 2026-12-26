import test from 'node:test'
import assert from 'node:assert/strict'
import {RELICS,POTIONS,CARDS,createRun} from '../docs/js/engine.mjs'
import {terms,textTerms} from '../docs/js/glossary.mjs'
import {rules} from '../docs/js/season.mjs'
import {storyPerk} from '../docs/js/story.mjs'

test('Аксессуары, реликвии, зелья и правила дня извлекают кликабельные теги свойств из Словаря',()=>{
  assert.deepEqual(textTerms(RELICS.nettles.desc),['thorns','balm'])
  assert.ok(terms.balm.desc.includes('Шип'))
  assert.ok(textTerms(RELICS.masonry.desc).includes('reserve'))
  assert.ok(textTerms(RELICS.howlStone.desc).includes('packPower'))
  assert.ok(textTerms(POTIONS.aegis.desc).includes('shield'))
  assert.ok(textTerms(POTIONS.aegis.desc).includes('backflash'))
  assert.ok(textTerms(POTIONS.rubyWine.desc).includes('enrich'))

  for(const item of [...Object.values(RELICS),...Object.values(POTIONS),...Object.values(rules)]){
    const keys=textTerms(item.desc)
    assert.equal(keys.length,new Set(keys).size,item.id)
    for(const key of keys){
      assert.ok(terms[key]?.name&&terms[key]?.desc&&terms[key]?.example,`${item.id}:${key}`)
    }
  }
})

test('Сюжетные развилки возвращают карту «Газуем!» и зелья для кнопки осмотра 🔍',()=>{
  const run=createRun({hero:'keeper',seed:'story-perk',date:'2026-12-27',runId:'story-perk-1'})
  assert.equal(storyPerk(run,'enter2',0),null)
  assert.deepEqual(storyPerk(run,'enter2',1),{type:'card',id:'sprint'})
  assert.equal(CARDS.sprint.name,'Газуем!')
  assert.deepEqual(storyPerk(run,'enter3',1),{type:'potion',id:'recovery'})
  assert.deepEqual(storyPerk(run,'enter4',1),{type:'potion',id:'mana'})
  run.potions=['life','mana','fire']
  assert.equal(storyPerk(run,'enter3',1),null)
  assert.deepEqual(storyPerk(run,'enter3',1,true),{type:'potion',id:'recovery'})
})
