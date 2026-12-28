import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mascotArt} from '../docs/js/art.mjs'
import {allChapters,bosses,script,prizeAside} from '../docs/js/story.mjs'
import {eventSceneArt,eventArt} from '../docs/js/event-art.mjs'
import {EVENTS,HEROES} from '../docs/js/content.mjs'
import {manga,counterScene,mangaPortrait} from '../docs/js/comic.mjs'

test('Все главы отрисовывают 2–3 кадра и отдельное облачко каждого говорящего',()=>{
 const ids=new Set()
 let slides=0
 for(const chapter of allChapters){
  const [key,who='keeper']=chapter.split('-')
  const prologue=key==='prologue'
  for(const v of script(key,who)){
   const current={v,key,who,prologue,boss:v.boss||bosses[v.part]}
   const result=manga({...current,reply:null})
   const n=result.match(/class="comic-panel /g).length
   assert(n===2||n===3,chapter)
   assert.equal(result.match(/class="comic-balloon[ "]/g).length,v.lines.length)
   assert(!result.includes('undefined'),chapter)
   assert(result.includes('class="comic-fx"'))
   for(const line of v.lines){
    assert(result.includes('comic-'+line.who),chapter)
    if(line.who==='boss'||line.pose==='rage')assert(result.includes('comic-balloon shout'))
   }
   for(const [i,outcome] of v.outcomes.entries()){
    const response=manga({...current,reply:i})
    assert(response.includes(outcome),chapter)
    assert(response.includes('comic-choice'),chapter)
   }
   for(const [,id] of result.matchAll(/\sid="([^"]+)"/g)){
    assert(!ids.has(id),'Повтор SVG id '+id)
    ids.add(id)
   }
   slides++
  }
 }
 assert.equal(slides,allChapters.length*3+1+2*Object.keys(HEROES).length)
})

const sprites={
 base:'regina-mascot-v2',shop:'regina-mascot-v2',smug:'regina-mascot-v2',
 follow:'pose-follow',love:'pose-follow',walk:'pose-walk',shock:'pose-walk',
 rage:'pose-rage',sad:'pose-sad','victory-wheel':'pose-victory-wheel',
 'positive-finish':'pose-positive-finish','sit-grounded':'pose-sit-grounded'
}
const poses=Object.keys(sprites)
const normalize=art=>art.replace(/av\d+-/g,'av-')
// Читаем исходные пропорции из заголовка PNG, включая горизонтальную позу.
const sourceSizes={
 'regina-mascot-v2':[926,1698],'pose-follow':[945,1663],'pose-walk':[932,1688],
 'pose-sad':[915,1719],'pose-rage':[918,1713],'pose-victory-wheel':[922,1706],
 'pose-sit-grounded':[1024,1536],'pose-positive-finish':[800,478]
}
let bytes=0
const ratios=new Map()
for(const name of new Set(Object.values(sprites))){
 const file=readFileSync(new URL('../docs/assets/'+name+'.png',import.meta.url))
 assert.equal(file.subarray(0,8).toString('hex'),'89504e470d0a1a0a',name)
 assert.equal(file.subarray(12,16).toString(),'IHDR',name)
 const [w,h]=sourceSizes[name]
 const width=file.readUInt32BE(16),height=file.readUInt32BE(20)
 assert(Math.abs(width-height*w/h)<.05,'Пропорции оригинала · '+name)
 assert.equal(file[25],6,'Цвет и прозрачность RGBA · '+name)
 bytes+=file.length
 ratios.set(name,{width,height})
}
test('Все восемь PNG занимают не больше четверти исходного объёма',()=>{
 assert.equal(ratios.size,8)
 assert(bytes<=6338408/4)
})
function checkSprite(art,pose){
 const images=art.match(/<image\b[^>]*>/g)||[]
 assert.equal(images.length,1,pose)
 const attrs=Object.fromEntries([...images[0].matchAll(/\s([\w:-]+)="([^"]*)"/g)].map(([,k,v])=>[k,v]))
 assert.equal(attrs.href,'./assets/'+sprites[pose]+'.png',pose)
 assert.equal(attrs.preserveAspectRatio,'xMidYMid meet',pose)
 assert(+attrs.width>0&&+attrs.height>0,pose)
 assert.deepEqual({width:+attrs.width,height:+attrs.height},ratios.get(sprites[pose]),'Размер PNG · '+pose)
 assert.doesNotMatch(art,/<filter\b|feDropShadow|feMorphology|feColorMatrix/)
 const light=art.indexOf('tavernGlow)')
 const shadow=art.indexOf('tavernShadow)')
 assert(light>0&&light<shadow&&shadow<art.indexOf('class="tavern-sprite"'),pose)
 return attrs.href
}
for(const mode of ['portrait','waist','face','full']){
 test('Леди HSRegina · 12 состояний, 8 исходных спрайтов · '+mode,()=>{
  const files=new Set(),ids=new Set()
  for(const pose of poses){
   const art=mascotArt(pose,mode)
   assert.match(art,/^<svg\b/)
   const viewBox=art.match(/viewBox="([^"]+)"/)?.[1].split(/\s+/).map(Number)
   assert(viewBox?.length===4&&viewBox.every(Number.isFinite)&&viewBox[2]>0&&viewBox[3]>0,pose)
   assert.doesNotMatch(art,/<img\b|undefined|NaN|Infinity/i)
   files.add(checkSprite(art,pose))
   const local=new Set()
   for(const [,id] of art.matchAll(/\sid="([^"]+)"/g)){
    assert(!ids.has(id),'Повтор SVG id '+id)
    ids.add(id)
    local.add(id)
   }
   for(const [,ref] of art.matchAll(/url\(#([^)]+)\)/g))assert(local.has(ref),pose+' · '+ref)
  }
  assert.equal(files.size,8)
 })
}

test('Диалоги используют оригинальные портреты. Неизвестная поза безопасна',()=>{
 assert.equal(normalize(mascotArt()),normalize(mascotArt('base','portrait')))
 for(const pose of poses){
  const portrait=mangaPortrait(pose)
  assert.match(portrait,/<svg\b/)
  checkSprite(portrait,pose)
 }
 assert.equal(normalize(mangaPortrait('../missing')),normalize(mangaPortrait('base')))
 assert(!mangaPortrait('base','<script>').includes('<script>'))
})

test('Свой сюжет в каждой из 108 виньеток и 108 миниатюр, ссылки на краски локальны',()=>{
 const subjects=new Set(),ids=new Set()
 for(const {id} of Object.values(EVENTS)){
  const [scene,mini]=[eventSceneArt(id),eventArt(id)]
  for(const image of [scene,mini]){
   assert.match(image,/^<svg .*viewBox="0 0 360 200"/,id)
   assert.doesNotMatch(image,/undefined|NaN|Infinity|<image\b|<foreignObject|mascot|balloon|counter/i,id)
   const refs=new Set()
   for(const [,name] of image.matchAll(/\sid="([^"]+)"/g)){
    assert(!ids.has(name),'Повтор SVG id · '+id)
    refs.add(name)
    ids.add(name)
   }
   for(const [,ref] of image.matchAll(/url\(#([^)]+)\)/g))assert(refs.has(ref),id+' · '+ref)
  }
  const subject=scene.split('<g class="ev-subject">')[1].split('</g><g class="ev-'+(EVENTS[id].act===3?'snow':'ash')+'">')[0].replaceAll(/evt\d+-/g,'evt-')
  assert(subject.length>550&&mini.replaceAll(/evt\d+-/g,'evt-').includes(subject),id)
  subjects.add(subject)
 }
 assert.equal(subjects.size,108)
})

test('В комнате события до и после выбора есть виньетка без Леди HSRegina, Лавка и награда сохраняют портрет',()=>{
 const code=readFileSync(new URL('../docs/js/game.mjs',import.meta.url),'utf8')
 const body=name=>code.split('function '+name+'(){')[1].split('\n}')[0]
 const room=body('eventRoom')
 assert.match(room,/eventSceneArt\(id\)/)
 assert.doesNotMatch(room,/mascot|mangaPortrait|counterScene|counter-wood|tavernShelf|balloon|eventAside/i)
 assert.equal(room.match(/\$\{head\}/g)?.length,2)
 assert.match(room,/event-loot/)
 assert.match(body('shop'),/counterScene\(s,/)
 assert.match(body('reward'),/counterScene\(s,/)
 const s={phase:'reward',totalFloor:2,hp:18,maxHp:71,reward:{cards:[]}}
 assert.equal(prizeAside({...s,hp:2})[0],'sad')
 s.reward.shard='elite'
 assert.equal(prizeAside(s)[0],'victory-wheel')
 const reward=counterScene(s,{title:'Победа!'})
 checkSprite(reward,'victory-wheel')
 assert.match(reward,/counter-wood/)
 const shop=counterScene({phase:'shop'},{title:'Лавка',pose:'follow',phrase:'Я здесь!'})
 checkSprite(shop,'follow')
 assert(shop.includes('portrait-follow')&&shop.includes('counter-wood'))
})
