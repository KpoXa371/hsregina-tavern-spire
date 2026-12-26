import test from 'node:test'
import assert from 'node:assert/strict'
import {RELICS,POTIONS} from '../docs/js/engine.mjs'
import {terms,textTerms} from '../docs/js/glossary.mjs'
import {rules} from '../docs/js/season.mjs'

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
