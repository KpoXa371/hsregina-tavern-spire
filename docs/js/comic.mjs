import {heroArt, enemyArt, relicArt, mascotArt, counterArt, mascotPose, tavernShelf} from './art.mjs'
import {prologueArt, sceneArt} from './lore.mjs'
import {HEROES, ENEMIES} from './content.mjs'
import {prizeAside} from './story.mjs'

const txt=s=>String(s??'').replace(/[<>"'&]/g,c=>`&#${c.charCodeAt(0)};`)
const emote=mark=>mark?`<span class="comic-mark" aria-hidden="true">${txt(mark)}</span>`:''
export function mangaPortrait(pose,marker='',mode='portrait'){
 pose=mascotPose(pose)
 if(mode!=='face')mode='portrait'
 return `<span class="comic-portrait portrait-${pose} mascot-crop-${mode}" data-pose="${pose}" aria-hidden="true">${mascotArt(pose,mode,marker)}</span>`
}
const sfx=word=>`<span class="comic-fx" aria-hidden="true">${txt(word)}</span>`
const backdrop=art=>`<div class="comic-scenery">${sceneArt(art)}</div>`
function flourTrail(){
 const treads=[[40,138,4],[32,99,-2],[92,93,13],[104,58,18],[162,58,36],[201,32,55]]
 return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 230 160" stroke="#291334" stroke-linejoin="round">
 <path d="M15 135 0 112 72 56 119 57 170 6 223 27 227 80 165 81 140 113 92 126 36 153Z" fill="#ffefdb" opacity=".8" stroke-width="4"/>
 <path d="M37 99 72 69 117 67 178 17 197 38 160 60 136 101 81 119" stroke="#fff8d2" fill="none" stroke-width="13"/>
 ${treads.map(([x,y,a])=>`<g transform="translate(${x} ${y-9}) rotate(${a+31})" fill="#43263a" stroke-width="2">
 <path d="M-10-4C-19-33 10-35 11-14L9-4Z M-8 1H8V11Q0 16-8 11Z"/>
 <path d="M-8-16 0-13 9-16M-7 6H6" stroke="#dfa869" stroke-width="3" fill="none"/></g>`).join('')}
 <g transform="translate(40 43) rotate(-23)" stroke-width="3">
 <path d="M-18 20-26-16H23L14 18Z" fill="#bec3e7"/><path d="M-27-15q2-9 10-10 14-22 26-3 15 0 15 13Z" fill="#fff6c2"/>
 <path d="M-18-11-9 14M-9-11-1 14" stroke="#fffdeb" stroke-width="4"/></g>
 </svg>`
}
function propPanel(v){
 const prop=v.gifts?`<div class="comic-gifts">${Object.values(HEROES).map(h=>relicArt(h.relic)).join('')}</div>`:
 `<div class="comic-prop">${v.item==='tracks'?flourTrail():prologueArt(v.item)}</div>`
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
 keeper:'✨',chrono:'❗',alchemist:'💧',mech:'⚡',pack:'🐾',pirate:'⚓',dragon:'🔥',murloc:'🌊'
}
function linePanel(line,i,props){
 const {v,who,boss,prologue,key}=props
 const lead=line.who
 const rival=lead==='boss',mine=lead==='hero'
 const name=mine?HEROES[who].name:rival?ENEMIES[boss].name:'Леди HSRegina'
 const picture=mine?heroArt(who):rival?enemyArt(boss,v.facet):''
 const marker=mine?speakerCaption[who]:key.startsWith('after')?'💧':'💢'
 const school=mine&&['pack','pirate','dragon','murloc'].includes(who)?' comic-'+who:''
 const portrait=picture?`<span class="comic-portrait portrait-${lead}">${picture}${emote(marker)}</span>`:mangaPortrait(line.pose)
 const accent=i===0&&!prologue?v.sfx:''
 const token=v.gift&&mine?`<div class="comic-token">${relicArt(HEROES[who].relic)}</div>`:v.item==='crown'&&mine?`<div class="comic-token">${prologueArt(v.item)}</div>`:''
 return `<div class="comic-panel comic-${lead}${school}${v.tactic&&lead==='mascot'?' comic-tip':''}${line.pose==='positive-finish'?' reclined':''}${rival&&key.startsWith('after')?' faded':''}" style="--panel:${i}">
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
export function counterScene(s,{pose,phrase,title,detail=''}){
 const kind=s.phase
 if(kind==='shop'&&pose==='base')pose='shop'
 if(kind==='reward')[pose,phrase]=prizeAside(s)
 const header=kind==='reward'?`Этаж ${s.totalFloor} пройден`:'HSRegina'
 return `<div class="comic-counter counter-${kind}" data-comic>
 <div class="counter-heading"><div><small>${header}</small><h2>${txt(title)}</h2></div>${detail}</div>
 <div class="comic-panel comic-mascot${pose==='positive-finish'?' reclined':''}">
 <div class="comic-window"><div class="comic-scenery">${tavernShelf()}</div>
 <div class="comic-actor">${mangaPortrait(pose)}</div>${balloon('Леди HSRegina',phrase,pose==='rage')}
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

