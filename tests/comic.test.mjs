import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mascotArt} from '../docs/js/art.mjs'
import {allChapters,bosses,script,eventAside,prizeAside} from '../docs/js/story.mjs'
import {EVENTS} from '../docs/js/content.mjs'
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
 assert.equal(slides,allChapters.length*3)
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
const ratios=new Map()
for(const name of new Set(Object.values(sprites))){
 const file=readFileSync(new URL('../docs/assets/'+name+'.png',import.meta.url))
 assert.equal(file.subarray(0,8).toString('hex'),'89504e470d0a1a0a',name)
 assert.equal(file.subarray(12,16).toString(),'IHDR',name)
 ratios.set(name,file.readUInt32BE(16)/file.readUInt32BE(20))
}
function checkSprite(art,pose){
 const images=art.match(/<image\b[^>]*>/g)||[]
 assert.equal(images.length,1,pose)
 const attrs=Object.fromEntries([...images[0].matchAll(/\s([\w:-]+)="([^"]*)"/g)].map(([,k,v])=>[k,v]))
 assert.equal(attrs.href,'./assets/'+sprites[pose]+'.png',pose)
 assert.equal(attrs.preserveAspectRatio,'xMidYMid meet',pose)
 assert(+attrs.width>0&&+attrs.height>0,pose)
 assert(Math.abs(attrs.width/attrs.height-ratios.get(sprites[pose]))<.001,'Пропорции исходного PNG · '+pose)
 return attrs.href
}
for(const mode of ['portrait','waist','face','full']){
 test('Маскот · 12 состояний, 8 исходных спрайтов · '+mode,()=>{
  const files=new Set(),ids=new Set()
  for(const pose of poses){
   const art=mascotArt(pose,mode)
   assert.match(art,/^<svg\b/)
   const viewBox=art.match(/viewBox="([^"]+)"/)?.[1].split(/\s+/).map(Number)
   assert(viewBox?.length===4&&viewBox.every(Number.isFinite)&&viewBox[2]>0&&viewBox[3]>0,pose)
   assert.match(art,/<filter\b/)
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

test('Маскот комментирует каждое событие, выбранный исход и добычу',()=>{
 const lines=new Set()
 for(const {id,name} of Object.values(EVENTS)){
  const [pose,text]=eventAside(id,null)
  assert(text?.length>5,id)
  lines.add(text)
  const scene=counterScene({phase:'event',event:{id,outcome:null}},{title:name,art:'hammer'})
  assert(scene.includes('portrait-'+pose)&&scene.includes(name))
  assert.notEqual(eventAside(id,'Вы продолжили путь.')[1],text)
 }
 assert.equal(lines.size,Object.keys(EVENTS).length)
 assert.equal(eventAside('coupon','Карта: Скам')[0],'rage')
 assert.equal(eventAside('wheel','−9 здоровья')[0],'sad')
 const s={phase:'reward',totalFloor:2,hp:18,maxHp:71,reward:{cards:[]}}
 assert.equal(prizeAside({...s,hp:2})[0],'sad')
 s.reward.shard='elite'
 assert.equal(prizeAside(s)[0],'victory-wheel')
 const shop=counterScene({phase:'shop'},{title:'Лавка',pose:'follow',phrase:'Я здесь!'})
 assert(shop.includes('portrait-follow')&&shop.includes('counter-wood'))
})
