import {heroArt, enemyArt, relicArt, cardArt, mascotArt, counterArt, mascotPose, tavernShelf} from './art.mjs'
import {prologueArt, sceneArt} from './lore.mjs'
import {eventArt} from './event-art.mjs'
import {HEROES, ENEMIES, EVENTS} from './content.mjs'
import {eventAside, prizeAside} from './story.mjs'

const txt=s=>String(s??'').replace(/[<>"'&]/g,c=>`&#${c.charCodeAt(0)};`)
const emote=mark=>mark?`<span class="comic-mark" aria-hidden="true">${txt(mark)}</span>`:''
export function mangaPortrait(pose,marker='',mode='portrait'){
 pose=mascotPose(pose)
 if(mode!=='face')mode='portrait'
 return `<span class="comic-portrait portrait-${pose} mascot-crop-${mode}" aria-hidden="true">${mascotArt(pose,mode,marker)}</span>`
}
const sfx=word=>`<span class="comic-fx" aria-hidden="true">${txt(word)}</span>`
const backdrop=art=>`<div class="comic-scenery">${sceneArt(art)}</div>`
function propPanel(v){
 const prop=v.gifts?`<div class="comic-gifts">${Object.values(HEROES).map(h=>relicArt(h.relic)).join('')}</div>`:
 `<div class="comic-prop">${prologueArt(v.item)}</div>`
 return `<div class="comic-panel comic-splash page-${v.item||'gifts'}" aria-hidden="true"><div class="comic-window">${backdrop(v.art)}${prop}${sfx(v.sfx)}</div></div>`
}
// Показываем слова волной, сразу резервируя итоговую высоту облачка.
function words(text){
 return txt(text).split(' ').map((word,i)=>`<span style="--word:${i}">${word}</span>`).join(' ')
}
function balloon(name,text,loud=false,detail=''){
 return `<div class="comic-balloon${loud?' shout':''}">
 <div class="comic-balloon-body"><b>${txt(name)}${detail}</b>
 <span class="comic-words" aria-label="${txt(text)}"><span aria-hidden="true">${words(text)}</span></span></div></div>`
}
const speakerCaption={
 keeper:'✨',chrono:'❗',alchemist:'💧',mech:'⚡',pack:'🐾'
}
function linePanel(line,i,props){
 const {v,who,boss,prologue,key}=props
 const lead=line.who
 const rival=lead==='boss',mine=lead==='hero'
 const name=mine?HEROES[who].name:rival?ENEMIES[boss].name:'Маскот HSRegina'
 const picture=mine?heroArt(who):rival?enemyArt(boss):''
 const marker=mine?speakerCaption[who]:key.startsWith('after')?'💧':'💢'
 const forest=mine&&who==='pack'?' comic-pack':''
 const portrait=picture?`<span class="comic-portrait portrait-${lead}">${picture}${emote(marker)}</span>`:mangaPortrait(line.pose)
 const accent=i===0&&!prologue?v.sfx:''
 const token=v.gift&&mine?`<div class="comic-token">${relicArt(HEROES[who].relic)}</div>`:v.item==='crown'&&mine?`<div class="comic-token">${prologueArt(v.item)}</div>`:''
 return `<div class="comic-panel comic-${lead}${forest}${line.pose==='positive-finish'?' reclined':''}${rival&&key.startsWith('after')?' faded':''}" style="--panel:${i}">
 <div class="comic-window">${i===0&&!prologue?backdrop(v.art):''}
 <div class="comic-actor">${portrait}${token}</div>
 ${balloon(name,line.text,rival||line.pose==='rage')}
 ${accent?sfx(accent):''}</div></div>`
}
export function manga({v,who,boss,prologue,key,reply}){
 const props={v,who,boss,prologue,key}
 return `<div class="manga art-${v.art} shot-${v.shot} stage-${v.part}${v.rescued||key==='ending'||key==='secret'?' rescued':''}${prologue?' comic-intro':''}${reply!=null?' finished':''}" data-comic>
 ${prologue?propPanel(v):''}${v.lines.map((line,i)=>linePanel(line,i,props)).join('')}
 </div>${reply!=null?`<div class="comic-choice"><b>${txt(v.options[reply])}</b>${txt(v.outcomes[reply])}</div>`:''}`
}
export function counterScene(s,{pose,phrase,art,title,detail=''}){
 const kind=s.phase
 if(kind==='shop'&&pose==='base')pose='shop'
 if(kind==='reward')[pose,phrase]=prizeAside(s)
 if(kind==='event')[pose,phrase]=eventAside(s.event.id,s.event.outcome)
 const header=kind==='event'?(EVENTS[s.event.id].rare?'Редкая встреча':'Событие')+' · '+s.act:kind==='reward'?`Этаж ${s.totalFloor} пройден`:'HSRegina'
 return `<div class="comic-counter counter-${kind}" data-comic>
 <div class="counter-heading"><div><small>${header}</small><h2>${txt(title)}</h2></div>${art?`<span class="counter-item">${kind==='event'?eventArt(s.event.id):cardArt(art)}</span>`:detail}</div>
 <div class="comic-panel comic-mascot${pose==='positive-finish'?' reclined':''}">
 <div class="comic-window"><div class="comic-scenery">${tavernShelf()}</div>
 <div class="comic-actor">${mangaPortrait(pose)}</div>${balloon('Маскот HSRegina',phrase,pose==='rage')}
 <div class="counter-wood" aria-hidden="true">${counterArt()}</div></div></div></div>`
}

// Нажатие на любой участок разворота дочитывает все реплики, не переключая главу.
if(typeof document!=='undefined'){
 const finish=e=>{
  const panels=e.target.closest?.('[data-comic]')
  if(panels)panels.classList.add('finished')
 }
 document.addEventListener('pointerdown',finish,{passive:true})
 document.addEventListener('click',finish)
}

