import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {HEROES,CARDS,RELICS,POTIONS,EVENTS,ENEMIES,STATUS} from '../docs/js/content.mjs'
import {terms} from '../docs/js/glossary.mjs'
import {allChapters,script,fireside} from '../docs/js/story.mjs'
import {manga} from '../docs/js/comic.mjs'
import {cardLore,relicLore,bossLore,spiritLore} from '../docs/js/lore.mjs'
import {cardInfo} from '../docs/js/engine.mjs'

test('Леди HSRegina · прежнее имя не встречается в текстах интерфейса и игровых данных',()=>{
 const old=/маскот/iu
 const check=(value,key)=>assert.ok(!old.test(JSON.stringify(value)),key)
 for(const [name,book] of Object.entries({HEROES,CARDS,RELICS,POTIONS,EVENTS,ENEMIES,STATUS,terms,cardLore,relicLore,bossLore,spiritLore})){
  for(const [id,value] of Object.entries(book))check(value,name+' · '+id)
 }
 for(const id in CARDS)for(const gold of [false,true])check(cardInfo({id,gold}),id)
 for(const chapter of allChapters){
  const [key,hero]=chapter.split('-')
  for(const choice of [0,1])check(script(key,hero,choice),chapter)
 }
 for(const hero in HEROES)for(let act=1;act<=3;act++)
  for(let floor=1;floor<15;floor++)check(fireside(hero,act,floor),hero+' · '+act+'.'+floor)
 // Включаем подписи для экранных дикторов, SVG, процедурные фразы и CSS content.
 const docs=fileURLToPath(new URL('../docs/',import.meta.url))
 for(const file of readdirSync(docs,{recursive:true})){
  if(/\.(?:m?js|html|svg|json|css)$/iu.test(file))check(readFileSync(join(docs,file),'utf8'),file)
 }
})

test('Подписи в комиксах, Монета Леди HSRegina и её история в Кодексе',()=>{
 const v=script('prologue','keeper')[0]
 assert.match(manga({key:'prologue',v,who:'keeper',prologue:true}),/<b>Леди HSRegina<\/b>/)
 assert.equal(RELICS.coin.name,'Монета Леди HSRegina')
 assert.match(terms.seal.example,/с Монетой Леди HSRegina — 45/)
 for(const id of ['north','deathChoir','lastCall'])assert.match(cardLore[id],/Леди HSRegina/)
 for(const id of ['coin','scarlet','die','clover'])assert.match(relicLore[id],/Леди HSRegina/)
 assert.match(relicLore.clover,/Леди HSRegina пролила зелье удачи/)
})
