import test from 'node:test'
import assert from 'node:assert/strict'
import {icon} from '../docs/js/art.mjs'
import {CURRENT_PATCH,PATCH_NOTES,markPatchSeen,shouldShowPatchNote} from '../docs/js/changelog.mjs'

test('Что нового · первая запись задаёт версию, у каждого пункта есть значок и текст',()=>{
 assert.equal(CURRENT_PATCH,PATCH_NOTES[0].version)
 assert.equal(CURRENT_PATCH,'5.6.0')
 assert.equal(PATCH_NOTES[0].title,'Что нового · v5.6')
 assert.equal(PATCH_NOTES[0].items.length,4)
 assert.equal(PATCH_NOTES[1].version,'5.5.0')
 assert.equal(PATCH_NOTES[2].version,'5.4.0')
 assert.equal(new Set(PATCH_NOTES.map(p=>p.version)).size,PATCH_NOTES.length)
 for(const patch of PATCH_NOTES){
  assert.match(patch.version,/^\d+\.\d+\.\d+$/)
  assert.ok(patch.title&&patch.greeting&&patch.items.length)
  for(const item of patch.items){
   assert.ok(item.title&&item.text)
   assert.ok(item.icon==='star'||icon(item.icon)!==icon('unknown'),item.icon)
  }
 }
 const v54=PATCH_NOTES.find(p=>p.version==='5.4.0')
 assert.equal(v54.title,'Что нового · v5.4')
 assert.equal(v54.items.length,5)
})

test('Новичок пропускает новости, а у вернувшегося игрока сюжет имеет приоритет',()=>{
 const account={profile:{runs:0}}
 assert.equal(shouldShowPatchNote(account,{isNewPlayer:true,hasStory:false}),false)
 const returning={isNewPlayer:false,hasStory:false}
 assert.equal(shouldShowPatchNote(account,returning),true)
 account.profile.seenPatch='5.3.1'
 assert.equal(shouldShowPatchNote(account,{...returning,hasStory:true}),false)
 assert.equal(shouldShowPatchNote(account,returning),true)
})

test('Отметка сохраняется в профиле и отключает повторный показ только для текущей версии',()=>{
 const profile=Object.freeze({runs:4,seenPatch:'5.3.1',name:'Янтарный Лис'})
 const saved=JSON.parse(JSON.stringify(markPatchSeen(profile)))
 assert.deepEqual(saved,{...profile,seenPatch:CURRENT_PATCH})
 assert.equal(shouldShowPatchNote({profile:saved},{isNewPlayer:false,hasStory:false}),false)
 assert.deepEqual(markPatchSeen(saved,'5.3.1'),profile)
})
