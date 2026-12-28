import {HEROES,score} from './engine.mjs'
import {builds} from './arsenal.mjs'
import {rank} from './limits.mjs'
import {runLoadout} from './records.mjs'
import {form} from './words.mjs'

const tg=globalThis.window?.Telegram?.WebApp
const ok=v=>Boolean(tg?.isVersionAtLeast?.(v))
export function telegram(back){
 if(!tg)return
 tg.ready?.();tg.expand?.()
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

export function challengeURL(run,streak=0){
 const build=builds[runLoadout(run)?.build]
 const hero=HEROES[run.hero].name+(build?' · «'+build+'»':'')
 const result=run.mode==='endless'?'Бесконечный Шпиль · акт '+run.act+' · этаж '+run.totalFloor+(run.exitedSafely?' · Вышел с трофеем':''):
  run.trueEnding?'Истинный финал':run.won?'Победа':'Этаж '+run.totalFloor
 const points=score(run)
 const fire=run.won&&streak>=2?'🔥 Серия побед — '+streak+' · ':''
 const text=hero+' · '+result+' · Возвышение '+rank[run.ascension]+'\n'+
  fire+points+' '+form(points,'очко','очка','очков')+'! Побьёшь мой результат в Шпиле Таверны?'
 const url='https://t.me/hsregina_spire_bot/game'
 return 'https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(text)
}

export function challengeFriend(run,streak,host=window){
 return openLink(challengeURL(run,streak),host)
}

export function sendFeedback(host=window){
 return openLink('https://t.me/hsregina_spire_bot?start=feedback',host)
}

function openLink(link,host){
 const app=host.Telegram?.WebApp
 if(typeof app?.openTelegramLink==='function'){
  try{return app.openTelegramLink(link)}catch{ /* Старые версии SDK могут не поддерживать пересылку. */ }
 }
 host.open(link,'_blank','noopener,noreferrer')
}
