// В <link> и SVG один и тот же относительный URL. Сохраняем и сам декодированный
// Image, и его обещание, чтобы при переходе между главами не создавать копии.
const cache=new Map()

function requestSprite(url,priority){
 const entry={}
 entry.ready=new Promise(resolve=>{
  let img
  const finish=()=>{
   if(img)img.onload=img.onerror=null
   resolve()
  }
  try{
   img=entry.image=new Image()
   img.decoding='async'
   img.fetchPriority=priority
   img.onerror=finish
   img.onload=async()=>{
    // Старые WebView умеют показывать PNG, даже если decode не поддержан или отклонён.
    try{await img.decode?.()}catch{}
    finish()
   }
   img.src=url
  }catch{finish()}
 })
 return entry
}

export function preloadSprites(links=document.querySelectorAll('link[rel="preload"][as="image"][data-mascot]')){
 for(const link of links){
  const url=link.getAttribute('href')
  if(url&&!cache.has(url))cache.set(url,requestSprite(url,link.getAttribute('fetchpriority')||'low'))
 }
}

// Дожидаемся только тех поз, которые присутствуют на первом экране.
// Если сеть пропала без onerror, меню и кнопка пропуска остаются доступны.
export async function waitForSprites(markup,limit=2500){
 const visible=[]
 for(const [url,entry] of cache){
  if(!markup.includes(url))continue
  if(entry.image)entry.image.fetchPriority='high'
  visible.push(entry.ready)
 }
 if(!visible.length)return
 let timeout
 try{
  await Promise.race([
   Promise.all(visible),
   new Promise(resolve=>{timeout=setTimeout(resolve,limit)})
  ])
 }finally{clearTimeout(timeout)}
}
