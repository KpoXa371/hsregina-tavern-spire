import {CURRENT_PATCH} from './changelog.mjs'

const release=/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/
export function isNewerVersion(remote,current=CURRENT_PATCH){
 if(![remote,current].every(v=>typeof v==='string'&&release.test(v)))return false
 const next=remote.split('.').map(BigInt),local=current.split('.').map(BigInt)
 for(let i=0;i<3;i++)if(next[i]!==local[i])return next[i]>local[i]
 return false
}

export function updateReloadUrl(href,version){
 // Фрагмент с данными Telegram не разбираем и не кодируем заново.
 const start=href.indexOf('#'),hash=start<0?'':href.slice(start)
 const url=new URL(start<0?href:href.slice(0,start))
 url.searchParams.set('v',version)
 return url.href+hash
}

export function createUpdateCheck(found){
 let nextCheck=0
 return async()=>{
  const now=Date.now()
  if(now<nextCheck)return
  nextCheck=now+600000
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),4000)
  let version
  try{
   const response=await fetch('./version.json?t='+now,{cache:'no-store',signal:controller.signal})
   if(!response.ok)return
   version=(await response.json())?.version
  }catch{return}
  finally{clearTimeout(timer)}
  if(isNewerVersion(version)){
   nextCheck=Infinity
   found(version)
  }
 }
}
