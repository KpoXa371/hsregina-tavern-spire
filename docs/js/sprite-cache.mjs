import {compact,sceneryRatio} from './display-budget.mjs'
import {heroArt,enemyArt,cardArt,relicArt} from './art.mjs'

const art={hero:heroArt,enemy:enemyArt,card:cardArt,relic:relicArt}
const cache=new Map()
const limit=96
const ratio=()=>compact?.matches?sceneryRatio():0

// Сохраняем пропорции viewBox. Вписывание в портрет и обрезку иллюстрации задаёт CSS.
async function bake(source,scale,key,entry){
 try{
  const [,w,h]=source.match(/viewBox="0 0 (\d+) (\d+)"/)
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(w*scale)
  canvas.height=Math.round(h*scale)
  const ctx=canvas.getContext('2d')
  if(!ctx||!canvas.toBlob)return
  const svg=new Image()
  const sized=source.replace('<svg ',`<svg width="${canvas.width}" height="${canvas.height}" `)
  svg.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sized)
  await svg.decode()
  if(cache.get(key)!==entry)return
  ctx.drawImage(svg,0,0)
  const blob=await new Promise(resolve=>canvas.toBlob(resolve))
  canvas.width=0
  if(!blob||cache.get(key)!==entry)return
  const image=new Image()
  image.className='sprite-baked'
  image.alt=''
  image.setAttribute('aria-hidden','true')
  image.setAttribute('data-sprite',key)
  entry.url=URL.createObjectURL(blob)
  image.src=entry.url
  await image.decode()
  if(cache.get(key)!==entry)return
  entry.image=image
  return image
 }catch{
  // При ошибке декодирования в WebView на экране остаётся исходный SVG.
  if(entry.url&&cache.get(key)===entry){
   URL.revokeObjectURL(entry.url)
   entry.url=null
  }
 }
}

export function sprite(kind,id,facet){
 const draw=art[kind]
 if(!compact||typeof createImageBitmap!=='function'||typeof Image!=='function'||
    typeof Blob!=='function'||!globalThis.URL?.createObjectURL||!URL.revokeObjectURL)return draw(id,facet)
 const scale=ratio(),key=[kind,encodeURIComponent(id),encodeURIComponent(facet||''),scale].join(':')
 let entry=cache.get(key)
 if(entry){
  cache.delete(key)
  cache.set(key,entry)
  if(entry.image)return entry.image.outerHTML
 }
 // Каждый встроенный SVG получает собственные id градиентов даже при повторах в руке.
 const source=draw(id,facet)
 if(scale&&!entry){
  if(cache.size>=limit){
   const oldest=cache.keys().next().value
   const url=cache.get(oldest).url
   cache.delete(oldest)
   if(url)URL.revokeObjectURL(url)
  }
  entry={}
  cache.set(key,entry)
  entry.ready=bake(source,scale,key,entry)
 }
 return source.replace('<svg ',`<svg data-sprite="${key}" `)
}

// При смене режима заменяем только графику, сохраняя выбор цели и положение карт.
export function resizeSprites(root){
 const scale=ratio()
 for(const el of root.querySelectorAll('[data-sprite]')){
  const [kind,id,facet,old]=el.dataset.sprite.split(':')
  if(+old!==scale)el.outerHTML=sprite(kind,decodeURIComponent(id),decodeURIComponent(facet))
 }
 mountSprites(root)
}

export function mountSprites(root){
 if(!compact?.matches)return
 for(const svg of root.querySelectorAll('svg[data-sprite]')){
  const key=svg.dataset.sprite,entry=cache.get(key)
  entry?.ready.then(image=>{
   if(image&&svg.isConnected&&compact.matches&&cache.get(key)===entry)svg.replaceWith(image.cloneNode())
  })
 }
}
