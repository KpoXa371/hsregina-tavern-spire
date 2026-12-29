// Сенсорные планшеты и узкие WebView используют один облегчённый режим.
// Переключатель экономии уменьшает разрешение эффектов и на настольном ПК.
export const compact=globalThis.matchMedia?.('(max-width: 520px), (pointer: coarse)')
export const saving=()=>!!globalThis.document?.documentElement?.hasAttribute('data-power-saving')
export const sceneryRatio=()=>saving()?1:Math.min(1.5,window.devicePixelRatio||1)
export const atmosphereRatio=()=>compact?.matches ? .55 : Math.min(1.5,window.devicePixelRatio||1)
export const fxRatio=()=>saving()?1:Math.min(compact?.matches?1.25:2,window.devicePixelRatio||1)

// WebView не всегда посылает visibilitychange при сворачивании Telegram.
export function observeActivity(notify){
 const app=window.Telegram?.WebApp
 let blurred=false,inactive=app?.isActive===false
 const sync=()=>notify(!document.hidden&&!blurred&&!inactive)
 window.addEventListener('blur',()=>{blurred=true;sync()})
 window.addEventListener('focus',()=>{blurred=false;sync()})
 document.addEventListener('visibilitychange',sync)
 app?.onEvent?.('deactivated',()=>{inactive=true;sync()})
 app?.onEvent?.('activated',()=>{inactive=false;sync()})
 sync()
}
