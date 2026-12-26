const tg=window.Telegram?.WebApp
const ok=v=>Boolean(tg?.isVersionAtLeast?.(v))
export function telegram(back){
 if(!tg)return
 tg.ready();tg.expand()
 if(ok('6.1')){
  tg.BackButton.onClick(back)
  tg.setHeaderColor(ok('6.9')?'#151026':'bg_color')
  tg.setBackgroundColor('#181123')
 }
 if(ok('7.7'))tg.disableVerticalSwipes()
 if(ok('8.0')){
  const resize=()=>{
   for (let side of ['top','bottom','left','right']){
    document.documentElement.style.setProperty('--inset-'+side,((tg.safeAreaInset?.[side]||0)+(tg.contentSafeAreaInset?.[side]||0))+'px')
   }
  }
  tg.onEvent('safeAreaChanged',resize);tg.onEvent('contentSafeAreaChanged',resize)
  resize()
 }
}
export function nav(visible){
 if(ok('6.1'))visible?tg.BackButton.show():tg.BackButton.hide()
}
export function buzz(level='light'){
 if(ok('6.1') && tg.initData)tg.HapticFeedback.impactOccurred(level)
 else if(navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate({light:9,medium:19,heavy:37}[level])
}
