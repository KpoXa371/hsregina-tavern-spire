import {execFileSync} from 'node:child_process'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {manga} from '../docs/js/comic.mjs'
import {script} from '../docs/js/story.mjs'
import {preloadSprites,waitForSprites} from '../docs/js/sprites.mjs'

const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8')
const tags=html.match(/<link\b[^>]*\bdata-mascot\b[^>]*>/g)||[]
const links=tags.map(tag=>({getAttribute:key=>tag.match(new RegExp('\\b'+key+'="([^"]*)"'))?.[1]}))
const files=links.map(t=>t.getAttribute('href'))
const v=script('prologue','keeper')[0]
const intro=manga({v,who:'keeper',prologue:true,key:'prologue'})

test('У восьми оригиналов есть относительный preload. Первый кадр получает высокий приоритет',()=>{
 const assets=readdirSync(new URL('../docs/assets/',import.meta.url))
   .filter(n=>/^(regina-mascot-v2|pose-[\w-]+)\.png$/.test(n)).map(n=>'./assets/'+n)
 assert.equal(links.length,8)
 assert.deepEqual([...files].sort(),assets.sort())
 for(const link of links){
  assert.equal(link.getAttribute('as'),'image')
  assert.equal(link.getAttribute('rel'),'preload')
  assert.equal(link.getAttribute('type'),'image/png')
  assert.equal(link.getAttribute('fetchpriority'),intro.includes(link.getAttribute('href'))?'high':'low')
 }
 assert.equal(files.filter(name=>intro.includes(name)).length,1)
})

test('На первом кадре ждём decode нужной позы. Медленная сеть, ошибка или семь других загрузок не удерживают игру',async t=>{
 const original=globalThis.Image
 t.after(()=>{if(original)globalThis.Image=original;else delete globalThis.Image})
 const images=new Map()
 let release,created=0
 globalThis.Image=class{
  constructor(){created++}
  set src(url){
   images.set(url,this)
  }
  decode(){
   this.calls=(this.calls||0)+1
   return new Promise(resolve=>{release=resolve})
  }
 }
 preloadSprites(links)
 preloadSprites(links)
 assert.equal(created,8)
 assert.equal(images.size,8)
 const [first,broken,older,declined,late]=files.map(url=>images.get(url))
 assert.equal(first.fetchPriority,'high')
 assert.equal(first.decoding,'async')
 assert.equal(late.fetchPriority,'low')
 const frames=[]
 const painting=waitForSprites(intro,1000).then(()=>frames.push('intro'))
 first.onload()
 await waitForSprites('<main>Меню</main>')
 assert.deepEqual(frames,[])
 assert.equal(first.calls,1)
 release()
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(frames,['intro'])
 await painting
 await waitForSprites(intro)
 assert.equal(first.calls,1)
 broken.onerror()
 older.decode=undefined
 await older.onload()
 declined.decode=async()=>{throw new Error('Декодирование отклонено WebView')}
 await declined.onload()
 await waitForSprites(files.slice(1,4).join(' '))
 await waitForSprites(files[4],5)
 assert.equal(late.fetchPriority,'high')
 assert.equal(late.calls,undefined)
 late.decode=async()=>{}
 await late.onload()
 await waitForSprites(files[4])
 assert.equal(late.onload,null)
 assert.equal(late.onerror,null)
})

test('Портрет на телефоне и при экономии заряда обходится статичным светом без SVG-фильтра',()=>{
 // Свежий модуль получает тот же объект MediaQueryList, что в настоящем браузере.
 const program=`
  const media={matches:true}
  globalThis.matchMedia=()=>media
  const {mascotArt}=await import('./docs/js/art.mjs')
  const compact=mascotArt('follow')
  media.matches=false
  globalThis.document={documentElement:{hasAttribute:name=>name==='data-power-saving'}}
  console.log(JSON.stringify([compact,mascotArt('follow')]))
 `
 const result=execFileSync(process.execPath,['--input-type=module','-e',program],{cwd:new URL('../',import.meta.url),encoding:'utf8'})
 for(const art of JSON.parse(result)){
  assert.match(art,/tavernGlow/)
  assert.match(art,/pose-follow.png/)
  assert.doesNotMatch(art,/<filter|feDropShadow/)
 }
})
