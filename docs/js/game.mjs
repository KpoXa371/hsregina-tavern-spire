import {BIOMES,biomeFor,biomeId,biomeKeys} from './biomes.mjs'
import {PATCH_NOTES,markPatchSeen,shouldShowPatchNote} from './changelog.mjs'
import {createUpdateCheck,updateReloadUrl} from './updates.mjs'
import {compact,observeActivity} from './display-budget.mjs'
import {heroGuides,heroBuildTips as plans} from './hero-guide.mjs'
import {poisonTick} from './fifth.mjs'
import {heroBuilds} from './synergy.mjs'
import {fullBelt,potionReward} from './potion-belt.mjs'
import {draftWeights} from './draft.mjs'
import {buildSummary,specialization,buildName,relicCategory,accessoryMatch,deckBuild} from './build-summary.mjs'
import {readLoadout,journalEntries,journalOutcome,recordName,normalizeHeroName,randomHeroName} from './records.mjs'
import {handState} from './hand.mjs'
import {turnGuard,busyPresses} from './turn-guard.mjs'
import {deckView} from './deck-view.mjs'
import {challengeFriend,sendFeedback} from './telegram.mjs'
import {form,tradeCaption} from './words.mjs'
import {coach,heroLessons,lessons,newLevel,restartTutorial} from './tutorial.mjs'
import {eventArt,eventSceneArt} from './event-art.mjs'
import {rivalTalk} from './boss-stories.mjs'
import {facets,facetFor} from './archon.mjs'
import {acts,bosses,allChapters,specific,storyState,invite,track,followUp,merchant,script,chapterTitle,chapterPart,fireside,biomeAside,chooseStory,perkLabel,storyPerk,storyFrame,migrateStory} from './story.mjs'
import {spiritNames,spirits,spiritInfo,huntPower,leaps,needsSpirit,echoFactor} from './pack.mjs'
import {spiritLore,cardLore,relicLore,bossLore,prismLore} from './lore.mjs'
import {manga, counterScene} from './comic.mjs'
import {builds} from './arsenal.mjs'
import {rules,rulesFor,rule,styles,owned,look} from './season.mjs'
import {rank,trials,lastFloor} from './limits.mjs'
import {endlessRules,exitScore} from './engine.mjs'
import {eventQuote,eventTargets,shardPrice,potionSlots,rerollPrice,canReroll,goldenWindow,removable,canTarget,targetIndices,bossFor,cardOptions,potionOptions,restAmount,createRun,act,available,canShard,canChoose,canPlay,score,cardInfo,HEROES,CARDS,STATUS,RELICS,POTIONS,ENEMIES,EVENTS} from './engine.mjs'
import {spiritArt,mascotArt,heroArt,enemyArt,cardArt,cardTypeArt,nodeArt,relicArt,potionArt,icon} from './art.mjs'
import {terms,battleTerms,cardTerms,textTerms,intentTerms,statusValue,enemyStatusHint,enemyStatuses} from './glossary.mjs'
import {forecast,handForecast,fishingForecast,planFor,defenseForecast} from './forecast.mjs'
import {animateCombat,rush,aim as drawAim,clearAim} from './combat-fx.mjs'
import {wake,pauseAudio,toggleSound,isMuted,sound,burst,soundtrack,mix,setLevel} from './fx.mjs'
import {account,persist,top,board,syncLabel,refreshDay,restore,start,save,saveBeforeUpdate,telegram,buzz,nav,setHeroName} from './client.mjs'
import {telegramRequired,serverConflict,acceptServer} from './client.mjs'
import {deal,clearCards,finishEffects,flashFoil,showBiome,showRewards,showScore} from './flight.mjs'
import {ambient,setPowerSaving} from './idle.mjs'
import {beforeTravel,afterTravel,workbench,rushForge} from './travel.mjs'
import {mountScenery} from './scenery.mjs'
import {sprite,mountSprites,resizeSprites} from './sprite-cache.mjs'
import {mountMapArt} from './map-art.mjs'
import {mountGarlands} from './winter.mjs'
import {shareResult} from './share.mjs'
import {preloadSprites,waitForSprites} from './sprites.mjs'

const $=q=>document.querySelector(q),by=id=>document.getElementById(id)
const root=by('game'), popup=by('overlay'),stage=by('stage')
const endGuard=turnGuard(disabled=>{
 const button=root.querySelector('.endbtn')
 if(button)button.disabled=disabled
})
const hs='<img class="avatar" alt="HSRegina" src="./assets/hsregina-avatar.png">'
const logo=`<span class="brand">${hs}<strong>HS<span>Regina</span></strong></span>`
const heroes=Object.keys(HEROES)
const names={fight:'Бой',elite:'Элита',rest:'Привал',event:'Событие',shop:'Лавка',boss:'Босс'}
const types={attack:'Атака',skill:'Навык',power:'Талант',curse:'Проклятие',status:'Статус'}
const rarity={common:'Обычная',rare:'Редкая',epic:'Эпическая',legendary:'Легендарная'}
const mascot=(pose='follow',mode='portrait')=>`<span class="mascot" role="img" aria-label="Леди HSRegina">${mascotArt(pose,mode)}</span>`
const esc=value=>String(value??'').replace(/[<>"'&]/g,c=>`&#${c.charCodeAt(0)};`)
const I=key=>`<span class="ico">${icon(key)}</span>`
const btn=(a,content,cl='',attrs='')=>`<button data-a="${a}" class="${cl}" ${attrs}>${content}</button>`
const ib=(a,key,title,cls='')=>btn(a,I(key),'round '+cls,`aria-label="${title}" title="${title}"`)
const banner=(title)=>`<div class="rule"><span>${title}</span></div>`
const line=(art,title,desc,cls='')=>`<div class="line ${cls}"><span class="mini">${art}</span><div><b>${title}</b><div class="sub">${desc}</div></div></div>`
const stat=(key,v,cls='')=>`<span class="stat ${cls}">${I(key)}${v}</span>`
const soundBtn=()=>ib('sound','settings','Настройки')
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches
let s=null,home=true,hero='keeper',ascension=0,selected=-1,pot=-1,layers=[],busy=false,timer,previous='',shopPose='shop',phrase='',period='day',filter='all'
const dirty=syncLabel
let personal=false,enteringBiome=false,recordScore=false
let endlessHero=''
const endlessSelected=()=>endlessHero===hero&&account.profile.heroPeak[hero]===true
const launch=()=>endlessSelected()?btn('endless','∞ Бесконечный Шпиль','goldBtn'):btn('normal',I('sword')+'Обычный поход','goldBtn')
const guardedTurn=new WeakMap()

let tale,review=null,codexTab='chapters'
const cut=()=>review||tale?.current
function scene(){
 const {key,hero:who,page,reply,prize}=cut(),mark=specific(key,who)
 const slides=script(key,who,tale.openings?.[mark],review?tale.routes?.[mark]:s)
 const v=review?slides[page]:storyFrame(s,cut(),slides[page])
 const boss=v.boss||bosses[v.part],prologue=key==='prologue',last=page===slides.length-1
 const choices=v.options.length&&reply==null
 const group=review?'Летопись':prologue?'Пролог':key==='secret'?'Истинный финал':key==='ending'?'Эпилог':'Акт '+v.part
 const next=!last?'Дальше'+I('right'):review?'К Летописи':prologue?'Выбрать героя':key.startsWith('before')?'В бой':key==='ending'||key==='secret'?'Итоги похода':'Дальше'+I('right')
 const option=(o,i)=>{
  const note=review?(tale.choices[mark]===i?'Ваш выбор в походе':''):perkLabel(s,key,i)
  const main=btn('reply:'+i,'<span>'+o+(note?'<small>'+esc(note)+'</small>':'')+'</span>',(i?'purpleBtn':'goldBtn')+' novel-reply')
  const perk=storyPerk(s,key,i,!!review)
  if(!perk)return main
  const cmd=perk.type==='card'?'info:'+perk.id:'brew:'+perk.id
  const label=perk.type==='card'?'Осмотреть карту «'+CARDS[perk.id].name+'»':'Осмотреть зелье «'+POTIONS[perk.id].name+'»'
  return `<div class="choice-with-zoom">${main}${ib(cmd,'search',label,'choice-zoom')}</div>`
 }
 return `<section class="cinema scroll cinema-novel"><header>${logo}<div class="grow"></div>${soundBtn()}${btn('skip','Пропустить »','skip')}</header>
 ${banner(group+' · '+(page+1)+' / '+slides.length)}
 <h2>${v.title}</h2>
 ${manga({v,who,boss,prologue,key,reply})}
 ${prize?'<div class="novel-perk">'+esc(prize)+'</div>':''}
 ${choices&&!review&&s?.mode==='daily'&&/^(enter|mid)/.test(key)?'<small class="novel-day">В забеге дня выбор меняет только диалог.</small>':''}
 <div class="sceneactions">${choices?v.options.map(option).join(''):btn('advance',next,'goldBtn')}</div></section>`
}
function advanceScene(skip=false){
 const v=cut()
 if(!v)return
 if(!skip&&v.page<script(v.key,v.hero).length-1){v.page++;v.reply=null}
 else if(review){review=null;render();codexTab='chapters';codex();return}
 else{
  tale.current=null
  if(v.key.startsWith('after'))followUp(tale,s)
 }
 if(!review)persist(true)
 render()
}
let branchFilter='',codexHero='any'
const schools=[['all','Общие'],['keeper','Кубок'],['chrono','Время'],['alchemist','Яд'],['mech','Мехи'],['pack','Стая'],['pirate','Флот'],['dragon','Пламя'],['murloc','Прилив'],['any','Все']]
const schoolTabs=(current,action)=>'<div class="tabs schools">'+schools.map(([id,n])=>
 btn(action+':'+id,n,current===id?'active':'',HEROES[id]?'aria-label="'+HEROES[id].name+'"':'')).join('')+'</div>'
const codexTabs=(lists,tab)=>'<div class="tabs">'+Object.entries({...lists,biomes:['Биомы'],builds:['Сборки']}).map(([id,t])=>btn('codextab:'+id,t[0],tab===id?'active':'')).join('')+'</div>'
function biomePage(id){
 const biome=BIOMES[id]
 const locals=Object.values(ENEMIES).filter(e=>e.biome===id)
 const rooms=Object.values(EVENTS).filter(e=>e.biome===id)
 const group=(type,label)=>banner(label)+locals.filter(e=>e.type===type).map(e=>
   line(enemyArt(e.id),e.name,esc(e.desc||bossLore[e.id]||'Следите за намерением над противником.'))).join('')
 layer(biome.name,'<p>'+biome.detail+'</p>'+group('boss','Боссы')+group('elite','Элита')+group('fight','Обитатели')+
  banner('События')+rooms.map(e=>tale.events?.includes(e.id)?eventCodex(e.id):line(eventArt(e.id),e.name,esc(e.desc))).join(''),'atlas-page')
}
function codex(){
 const tab=codexTab
 const lists={chapters:['Летопись',allChapters,tale.seen],cards:['Карты',Object.keys(CARDS),tale.cards],relics:['Реликвии',Object.keys(RELICS),tale.relics],bosses:['Боссы',Object.keys(bossLore),tale.bosses],events:['События',Object.keys(EVENTS),tale.events||[]],brews:['Зелья',Object.keys(POTIONS),tale.potions||[]],spirits:['Духи',Object.keys(spirits),tale.spirits||[]]}
 if(tab==='biomes'){
  layer('Атлас Шпиля',codexTabs(lists,tab)+biomeKeys.map(id=>{
   const biome=BIOMES[id]
   const locals=Object.values(ENEMIES).filter(e=>e.biome===id)
   return btn('biome:'+id,`<div class="grow"><b>${biome.name}</b><small>${biome.detail}</small></div>`+enemyArt(locals.find(e=>e.type==='boss').id)+I('right'),'service wide region-row '+id)
  }).join(''))
  return
 }
 const total=Object.values(lists).reduce((a,l)=>a+l[1].length,0)
 const done=Object.values(lists).reduce((a,l)=>a+l[2].length,0)
 if(tab==='builds'){
  layer('Кодекс Таверны',`${codexTabs(lists,tab)}
  <h2>Сборки · ${Object.keys(builds).length}</h2><small>Выберите направление, чтобы изучить карты. Счётчик показывает, сколько вы уже открыли.</small>${buildIndex()}`)
  return
 }
 const [,ids,known]=lists[tab]
 const all=tab==='cards'&&codexHero!=='any'?ids.filter(id=>CARDS[id].hero===codexHero):ids
 const unlocked=all.filter(id=>known.includes(id))
 // Стартовую пару можно посмотреть до первого похода. Запись в Летописи открывает сам поход.
 const previews=tab==='cards'&&HEROES[codexHero]?all.filter(id=>CARDS[id].basic&&!known.includes(id)):[]
 const starter=previews.map(id=>listing({id},'info:'+id,'В стартовой колоде · '+cardInfo(id).desc,I('right'))).join('')
 const label=previews.length?'Начните поход этим героем, чтобы открыть истории стартовых карт.':tab==='spirits'?'Призовите духа за Повелителя Стаи.':tab==='chapters'?'Открывайте главы разными героями.':tab==='cards'?'Берите карты в руку или колоду.':tab==='relics'?'Найдите реликвию в походе.':tab==='events'?'Посещайте неизвестные комнаты.':tab==='brews'?'Получайте зелья в награду или в Лавке.':'Для записи в летописи одолейте босса.'
 const body=unlocked.map(id=>{
  if(tab==='chapters'){
   const [key,h]=id.split('-')
   const choice=tale.choices[id]
   let desc=h?HEROES[h].name:'Завязка истории'
   if(choice!=null)desc+=' · «'+script(key,h,undefined,tale.routes?.[id]).at(-1).options[choice]+'»'
   return btn('replay:'+id,line(h?heroArt(h):icon('book'),chapterTitle(key,tale.routes?.[id]),esc(desc))+I('play'),'service wide')
  }
  if(tab==='spirits')return line(spiritArt(id),spirits[id].name,esc(spiritLore[id]))
  if(tab==='events')return eventCodex(id)
  if(tab==='brews')return btn('brew:'+id,line(potionArt(id),POTIONS[id].name,rarity[POTIONS[id].rarity]+' · '+POTIONS[id].desc),'glass wide')
  if(tab==='cards')return listing({id},'info:'+id,esc(cardLore[id]))
  if(tab==='relics')return btn('relic:'+id,line(relicArt(id),RELICS[id].name,esc(relicLore[id])),'glass wide')
  return line(enemyArt(id),ENEMIES[id].name,esc(bossLore[id]))
 }).join('')
 layer('Кодекс Таверны',`<div class="codexbar"><b>${done} / ${total}</b><progress value="${done}" max="${total}"></progress><b class="yellow">${Math.floor(done*100/total)}%</b></div>
 ${codexTabs(lists,tab)}
 ${tab==='cards'?schoolTabs(codexHero,'school'):''}
 ${tab==='chapters'?btn('autoskip',I(tale.auto?'check':'play')+(tale.auto?'Автопропуск просмотренных включён':'Показывать все сцены'),'quiet wide'):''}
 <small>Открыто ${unlocked.length} из ${all.length}. ${label}</small>
 ${starter}${body}${unlocked.length<all.length?line(icon('lock'),'Не открыто · '+(all.length-unlocked.length),label,'dim'):''}`)
}
function seal(){
 const details={rest:'На привале откажитесь от лечения и ковки.',elite:'На узле элиты выберите усиленный бой. Вместо реликвии получите осколок.',shop:'Выкупите осколок в лавке за '+shardPrice(s)+' монет.'}
 layer('Печать Таверны',`<p>Все три осколка нужно собрать в одном забеге до победы над последним боссом III акта. Тогда за троном откроется тайный четвёртый акт.</p>
 ${Object.entries(details).map(([k,t])=>line(nodeArt(k),names[k]+(s.shards.includes(k)?' · Получен':''),t,s.shards.includes(k)?'earned':'')).join('')}
 ${s.shards.length===3?line(icon('crown'),'Ключ Таверны собран','Путь за трон открыт.','earned'):''}`)
}
function faceNode(id){
 const n=s.map.find(v=>v.id===id)
 if(n?.hazard)return layer('Засада · этаж '+n.y,`<div class="sceneicon">${nodeArt('fight')}</div>
  <h2>Враги идут отрядом</h2><p>Здесь вас ждут два или три противника. За победу получите на 8 монет больше обычного.</p>
  ${btn('regular:'+id,'Вступить в бой','goldBtn')}${btn('back','Выбрать другой путь','quiet wide')}`)
 if(n?.type==='elite'&&canShard(s,'elite'))return layer('Испытание Печати',`<div class="sceneicon">${nodeArt('elite')}</div>
 <p>Усиленная элита получает ещё 15% здоровья и 10% урона. За победу вы заберёте осколок вместо реликвии.</p>
 ${btn('elite:'+id,'Сразиться за осколок','goldBtn')}${btn('regular:'+id,'Обычная элита · реликвия','purpleBtn')}`)
 return runAction({type:'node',id})
}
function facetRule(id){
 const {name,rule}=facets[id]
 return `<div class="facet-rule" data-facet="${id}"><b>${name}</b>${rule}</div>`
}
function special(){
 const facet=facetFor(s)
 return `<section class="view scroll encounter secretroom">
 ${banner('Тайный акт IV')}<h2>${acts[4]}</h2><div class="archonart">${enemyArt('archon',facet)}</div>
 <h3>${ENEMIES.archon.name}</h3>${facetRule(facet)}<p>${ENEMIES.archon.desc}</p>
 ${btn('node:'+s.map[0].id,'Повернуть Ключ Таверны','goldBtn')}</section>`
}

function vibrationSwitch(){
 const on=account.profile.haptics
 const phone='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M4 8v8M1 10v4M20 8v8M23 10v4M11 18h2"/></svg>'
 return btn('haptics',phone+'Вибрация <small>'+(on?'Вкл':'Выкл')+'</small><span aria-hidden="true"></span>',
  'vibration-switch wide','role="switch" aria-label="Вибрация" aria-checked="'+on+'"')
}
const feedbackButton=(label='💬 Отзыв / Баг')=>btn('feedback',label,'quiet feedback-btn wide')
function showPatchNotes(){
 const patch=PATCH_NOTES[0]
 const items=patch.items.map(item=>`<li>${I(item.icon)}<div><b>${item.title}</b><p>${item.text}</p></div></li>`).join('')
 layer(patch.title,`<div class="reaction">${mascot('victory-wheel')}<div><small>Леди HSRegina</small><p>${patch.greeting}</p></div></div>
  <ul class="patch-notes-list scroll" tabindex="0">${items}</ul>
  ${btn('back','Вперёд в Шпиль!','goldBtn')}`,'patch-notes-sheet')
}
function soundMenu(){
 const current=by('mixer')
 if(current)return dismissMix()
 const el=document.createElement('section')
 el.id='mixer';el.className='glass';el.role='dialog';el.setAttribute('aria-label','Настройки')
 el.innerHTML='<header><h3>'+I('settings')+'Настройки</h3>'+ib('mixclose','close','Закрыть настройки')+'</header>'+
  '<h4>Звук</h4>'+
  ['music','effects'].map(id=>{
   const name=id==='music'?'Музыка':'Эффекты'
   return '<label for="vol-'+id+'">'+name+'<output id="out-'+id+'"></output></label>'+
    '<input aria-label="'+name+'" type="range" id="vol-'+id+'" min="0" max="100" step="1" value="'+mix()[id]+'">'
  }).join('')+btn('mute','','quiet wide')+
  '<h4>Устройство</h4>'+vibrationSwitch()+
  btn('powerSaving',I('energy')+'Экономия заряда<span aria-hidden="true"></span>','eco-switch wide','role="switch" aria-describedby="eco-hint"')+
  '<small id="eco-hint">Экономия отключает фоновые эффекты и дыхание героев. Фон остаётся.</small>'+
  '<h4>Игра</h4><div class="game-settings">'+btn('learn',I('help')+'Обучение','quiet wide')+
  btn('patchNotes',I('book')+PATCH_NOTES[0].title,'quiet wide')+feedbackButton(I('chat')+'Обратная связь')+'</div>'
 const btnRect=$('[data-a="sound"]').getBoundingClientRect()
 el.style.setProperty('--mixer-top',(btnRect.bottom-stage.getBoundingClientRect().top+7)+'px')
 stage.append(el)
 el.addEventListener('input',e=>{
  if(e.target.type==='range'){setLevel(e.target.id.slice(4),e.target.valueAsNumber);refreshMix()}
 })
 el.addEventListener('change',e=>{if(e.target.id==='vol-effects')sound('block')})
 refreshMix();updateBack()
}
function refreshMix(){
 const menu=by('mixer')
 if(!menu)return
 const data=mix(),muted=isMuted()
 $('[data-a="sound"]').setAttribute('aria-expanded','true')
 menu.classList.toggle('silence',muted)
 menu.querySelector('.eco-switch').setAttribute('aria-checked',String(account.profile.powerSaving))
 for(const key of ['music','effects']){
  by('out-'+key).value=data[key]+'%'
  by('vol-'+key).value=data[key]
 }
 menu.querySelector('[data-a="mute"]').innerHTML=I(muted?'mute':'sound')+(muted?'Включить звук':'Выключить звук')
}
function dismissMix(){
 by('mixer')?.remove()
 $('[data-a="sound"]')?.setAttribute('aria-expanded','false')
 updateBack()
}

function termCopy(key){
 const {name,desc,example,icon}=terms[key]
 return '<div class="term-copy"><b>'+I(icon)+name+'</b><p>'+desc+'</p><div>'+example+'</div></div>'
}
function chips(keys){
 return '<div class="tags">'+keys.map(entry=>{
  const [id,value]=typeof entry==='string'?[entry,'']:entry
  const t=terms[id]
  return btn('explain:'+id,I(t.icon)+t.name+(value?' · '+statusValue(id,value):''),'tag','aria-expanded="false"')
 }).join('')+'</div><div class="inline-help" aria-live="polite"></div>'
}
function tagSection(keys){
 if(!keys.length)return ''
 return '<small class="tag-caption">Нажмите на тег, чтобы увидеть описание и пример</small>'+chips(keys)
}
function cardChips(c,hero){
 return tagSection(cardTerms(c,hero))
}
function textChips(text){
 return tagSection(textTerms(text))
}
function explain(id,source){
 if(!source?.closest('.tags'))return
 const tags=source.closest('.tags'),area=tags.nextElementSibling
 tags.firstElementChild?.classList.remove('tag-hint')
 const open=source.getAttribute('aria-expanded')!=='true'
 for(const el of tags.children)el.setAttribute('aria-expanded',String(open&&el===source))
 area.innerHTML=open?termCopy(id):''
 if(open)area.scrollIntoView({block:'nearest',behavior:motion()?'smooth':'instant'})
}
function dictionary(){
 const {statuses:groups,foes,hand,mechanic}=battleTerms(s)
 const active='<section class="live-terms"><h3>'+I('energy')+'Сейчас в этом бою</h3>'+
  '<strong>'+terms[mechanic].name+'</strong><p>'+HEROES[s.hero].desc+'</p>'+
  foes.map(v=>'<div class="enemy-plan">'+I(v.plan.symbol)+'<div><b>'+v.name+' · '+esc(v.plan.label)+'</b><small>'+esc(v.plan.desc)+'</small></div></div>').join('')+
  (s.battle.enemies[0]?.id==='archon'?facetRule(facetFor(s)):'')+
  groups.map(g=>'<h4>'+g.name+' · эффекты</h4>'+chips(g.values)).join('')+
  (hand.length?'<h4>Карты в руке</h4>'+chips(hand):'')+'</section>'
 const index=Object.entries(terms).sort((a,b)=>a[1].name.localeCompare(b[1].name,'ru')).map(([id,t])=>
  '<details data-key="'+id+'"><summary>'+I(t.icon)+t.name+I('right')+'</summary><p>'+t.desc+'</p><div>'+t.example+'</div></details>').join('')
 layer('Словарь', '<div class="lookup">'+I('search')+'<input autocomplete="off" type="search" aria-label="Найти термин" placeholder="Например, Божественный щит"></div>'+
  active+'<h3 class="allterms">Справочник</h3><div class="term-index">'+index+'</div><p id="no-term" hidden>Такого термина нет. Попробуйте другое слово.</p>','dictionary')
 $('.lookup input').addEventListener('input',e=>{
  const norm=t=>t.toLowerCase().replaceAll('ё','е')
  const q=norm(e.target.value.trim())
  $('.live-terms').hidden=!!q
  let count=0
  for(const entry of document.querySelectorAll('.term-index details')){
   const id=entry.dataset.key,t=terms[id]
   entry.hidden=!norm([id,t.name,t.desc,id==='exhaust'?'exhaust':''].join(' ')).includes(q)
   if(!entry.hidden)count++
  }
  by('no-term').hidden=count!==0
  $('.sheet-body').scrollTop=0
 })
}

function clearForecast(){
 for(const el of document.querySelectorAll('.preview-strip,.preview-note,.hand-preview'))el.remove()
}
function showForecast(index,potion,focus=null){
 clearForecast()
 if(s.hero==='murloc'){
  const bonuses=handForecast(s,index,potion)
  for(const el of root.querySelectorAll('[data-hand]')){
   const next=bonuses.get(s.battle.hand[+el.dataset.hand].uid)
   if(!next)continue
   const mark=document.createElement('span')
   mark.className='hand-buff hand-preview'
   mark.textContent='→+'+next
   el.querySelector('.card').append(mark)
  }
 }
 const preview=forecast(s,index,potion,focus,spiritFocus)
 preview.forEach((v,i)=>{
  const e=s.battle.enemies[i],bar=by('foe'+i)?.querySelector('.lifebar')
  if(!bar)return
  const label=v.lethal?I('skull')+'ДОБИВАНИЕ':v.revived?'Оживает · '+v.remaining+' HP':v.damage?'−'+v.damage+' HP':
   v.shield?'Щит −'+v.shield:v.absorbed?'Блок −'+v.absorbed:v.poison?'Яд +'+v.poison:''
  if(!label)return
  const note=document.createElement('span')
  note.className='preview-note'+(v.lethal?' lethal':!v.damage?' stopped':'')
  note.innerHTML=label
  note.setAttribute('role','status')
  bar.closest('.foe').querySelector('.creature').append(note)
  if(v.damage){
   const slice=document.createElement('span')
   slice.className='preview-strip'
   slice.style.left=v.remaining*100/e.maxHp+'%'
   slice.style.width=v.damage*100/e.maxHp+'%'
   bar.querySelector('i').after(slice)
  }
 })
}
// После победы движок уже может вести к Архонту, пока в кадре ещё босс III акта.
// В Летописи берём путь записанного похода, даже если на фоне сейчас идёт другой.
function themeRoute(page){
 const v=cut()
 if(!v)return page==='home'||page==='result'?{hero:s?.hero&&!home?s.hero:hero}:s
 if(['prologue','ending','secret'].includes(v.key))return {hero:v.hero}
 const route=review?tale.routes?.[specific(v.key,v.hero)]:s
 return {hero:v.hero,biomes:route?.biomes,act:chapterPart(v.key,route),facet:route?.facet}
}
function updateTheme(page,route){
 const key=cut()?.key
 if(page==='result')return soundtrack('result',s)
 if(key==='ending'||key==='secret')return soundtrack('result',review?{...route,act:chapterPart(key),won:true}:s)
 if(key?.startsWith('before')){
  const intro=!review&&s?.battle?.type==='boss'?s:{...route,enemy:rivalTalk[key].id}
  return soundtrack('bossIntro',intro)
 }
 if(!route?.act)return soundtrack('home',route)
 soundtrack(['scene','gift','reward','accessory','interlude'].includes(page)?'map':page,route)
}

function toast(msg){
 const el=by('toast');clearTimeout(timer);el.textContent=msg;el.classList.add('show')
 timer=setTimeout(()=>el.classList.remove('show'),3500)
}
const needsName=()=>account.profile.named!==true
const heroDisplayName=()=>needsName()?'Странник':normalizeHeroName(account.profile.name)||'Странник'
function updateBack(){nav(!needsName()&&(!!by('mixer')||!!cut()||!!layers.length||!home||selected>=0||pot>=0))}
function layer(title,body,kind=''){
 layers.push({title,body,kind,top:0});drawPopup()
}
function drawPopup(){
 const v=layers.at(-1)
 pauseAudio(layers.some(layer=>layer.kind==='pause-menu'))
 const guest=v?.kind==='guestbook'
 popup.classList.toggle('book-open',guest)
 popup.classList.toggle('open',!!v)
 popup.innerHTML=v?`<section class="sheet ${v.kind}" role="dialog" aria-modal="true" aria-label="${esc(v.title)}">
 <header><h2>${v.title}</h2>${guest&&needsName()?'':ib('back','close','Закрыть')}</header><div class="scroll sheet-body">${v.body}</div></section>`:''
 root.inert=!!v
 if(v) $('.sheet-body').scrollTop=v.top
 const profile=account.profile
 if(!profile.runs&&!profile.cardTagHintSeen){
  const first=popup.querySelector('.cardinfo .tag')
  if(first){
   first.classList.add('tag-hint')
   profile.cardTagHintSeen=true
   persist()
  }
 }
 updateBack()
}
function closeAll(){layers=[];drawPopup()}
function back(){
 if(telegramRequired||by('sync-conflict'))return
 if(needsName())return
 if($('.coach'))return advanceCoach(true)
 if(busy)return rushForge()||rush()
 if(by('mixer'))return dismissMix()
 if($('.png-preview'))return $('.png-preview').close()
 if(layers.length){
  if(layers.pop().kind==='patch-notes-sheet'){
   account.profile=markPatchSeen(account.profile)
   persist(true)
  }
  drawPopup();return
 }
 if(cut())return advanceScene(true)
 if(selected>=0||pot>=0){clearSelection();updateSelection();return}
 if(home)return
 if(s.phase==='result'){home=true;render();return}
 pause()
}
function clearSelection(){selected=pot=-1;spiritFocus=0}
function jewel(v,part='both'){
 const dark=['curse','status'].includes(v.type)
 const kind=dark?'burnt':v.rarity
 const gem={common:'M18 3 30 18 18 33 6 18Z',rare:'M18 2 32 12 29 24 18 34 7 24 4 12Z',epic:'M18 1 32 10 32 25 18 35 4 25 4 10Z',legendary:'M18 2 28 5 34 17 26 31 18 34 10 31 2 17 8 5Z',burnt:'M18 2 30 10 25 16 32 21 18 34 5 22 11 15 7 11Z'}[kind]
 const crown=kind==='legendary'?`<span class="crest"><svg aria-hidden="true" viewBox="0 0 116 32"><g stroke="#642613" stroke-linejoin="round" stroke-width="1.5" fill="#ffb02c">${[1,-1].map(n=>`<g transform="translate(58 0) scale(${n} 1)"><path d="M12 17Q35 16 54 3Q52 12 40 17L49 16Q38 25 14 26Z"/><path d="M18 19L49 8 34 17 19 22Z" stroke="none" fill="#fff49c"/></g>`).join('')}<path d="M42 25 36 7 49 15 58 1 67 15 80 7 74 25 58 31Z"/><path d="M43 22 39 12 49 18 58 5 67 18 76 12 73 22 58 26Z" stroke="none" fill="#fff098"/><path fill="#f3411b" d="M58 10 64 19 58 27 52 19Z"/></g></svg></span>`:''
 if(part==='crest')return crown
 return (part==='stone'?'':crown)+`<span class="stone ${kind}" role="img" aria-label="${dark?types[v.type]:rarity[v.rarity]}"><svg viewBox="0 0 36 36"><path d="${gem}" fill="var(--stone)" stroke="#180e22" stroke-width="5"/><path d="${gem}" fill="var(--stone)" stroke="var(--glint)" stroke-width="2"/><path d="M18 4 11 18 18 28 25 18Z" fill="#fff" opacity=".34"/><path d="M8 13 18 4 13 15 10 19Z" fill="#fff"/><path d="M18 30 12 20 24 16Z" fill="var(--shade)" opacity=".78"/><path d="M18 4 26 11 23 14Z" fill="#fff8d3"/></svg></span>`
}
function dailyRules(ids){
 return ids.map((id,i)=>line(icon(rules[id].icon),rules[id].name,rules[id].desc,'daily-rule '+(i?'trial':'gift'))).join('')+textChips(ids.map(id=>rules[id].desc).join(' '))
}
function backArt(id){
 const [name,,symbol,c,d,edge]=styles[id]
 return `<span class="cardback design" data-back="${id}" title="${name}" style="--felt:${c};--cloth:${d};--thread:${edge}">${id==='classic'?hs:I(symbol)}</span>`
}
function wardrobe(){
 const p=account.profile
 layer('Рубашки и титулы',`<small>Выберите рубашку колоды и титул по отдельности. Новые пары открываются за достижения.</small>`+Object.entries(styles).sort(([a],[b])=>+owned(p,b)-owned(p,a)).map(([id,[name,title]])=>{
  const open=owned(p,id)
  return `<div class="wardrobe ${open?'':'locked'}">${backArt(id)}<div class="grow"><b>${name}</b><small>${title}</small>${open?`<div class="equip">${['back','title'].map((k,i)=>btn('equip:'+k+':'+id,(look(p,k)===id?I('check'):'')+(i?'Титул':'Рубашка'),look(p,k)===id?'worn':'')).join('')}</div>`:'<small>'+I('lock')+p.challenges[id]+'</small>'}</div></div>`
 }).join(''))
}
function giftChoice(g,i){
 const item=g.kind==='potion'?POTIONS[g.id]:CARDS[g.id]
 let art,caption,note,preview
 if(item){
  const potion=g.kind==='potion',star=g.kind==='polish'
  art=potion?potionArt(g.id):cardArt(g.id)
  caption=item.name+(star?' ★':'')
  preview=ib(potion?'brew:'+g.id:'previewCard:'+g.id+':'+Number(star),'search','Осмотреть «'+caption+'»','parcel-zoom')
 }else art=I(g.kind==='health'?'hp':'gold')
 switch(g.kind){
  case 'potion':note='Добавить зелье на пояс';break
  case 'health':caption='Крепкий завтрак';note='+'+g.amount+' ХП и столько же к максимуму';break
  case 'gold':caption='Мелочь на удачу';note='+'+g.amount+' монет';break
  case 'polish':note='Улучшить эту карту в колоде';break
  case 'trade':note='Вместо карты «'+CARDS[g.from].name+'»';break
  case 'rare':note='Взять редкую карту за '+g.cost+' ХП';break
  case 'credit':caption='Аванс в долг';note='+'+g.amount+' монет за −'+g.cost+' к максимуму ХП';break
 }
 const kind=['В дорогу','Для колоды','Сделка'][i]
 return '<div class="parcel glass parcel-'+i+'">'+btn('gift:'+i,
   '<span class="parcel-art">'+art+'</span><span class="parcel-copy"><small>'+kind+'</small><b>'+caption+'</b><span>'+note+'</span></span>'+(!preview?I('right'):''),'parcel-take')+(preview||'')+'</div>'
}
function roadGift(){
 return '<section class="view scroll parcels">'+counterScene(s,{pose:'follow',phrase:'За прошлый поход с меня гостинец. Только один, а то в гору не унесёшь!',title:'Гостинец на дорожку'})+
  banner('Выберите один подарок')+s.roadGifts.map(giftChoice).join('')+
  '<p>Загляните под лупу, чтобы узнать свойства карты или зелья.</p></section>'
}
function accessory(){
 const {tier,options}=s.accessory,summary=buildSummary(s)
 return `<section class="view scroll trinkets">${banner('Акт '+s.act+' · Этаж 7')}<h2>${tier==='small'?'Малый':'Большой'} Аксессуар</h2><p>Оставьте себе одну из четырёх реликвий до конца похода.</p>
 ${options.map((id,i)=>{
 const r=RELICS[id],match=accessoryMatch(summary,r.build)
 return btn('study:'+i,`<span class="trinket-icon">${relicArt(id)}</span><div class="grow"><small>${relicCategory(r)}</small><b>${r.name}</b>${match}<p>${r.desc}</p></div>${I('right')}`,'accessory-item glass wide'+(match?' build-secondary':''))
 }).join('')}</section>`
}
function study(i){
 const id=s.accessory.options[i],r=RELICS[id]
 layer(r.name,`<div class="sceneicon">${relicArt(id)}</div>${banner(relicCategory(r))}${accessoryMatch(buildSummary(s),r.build)}<p>${r.desc}</p><small>${esc(r.lore)}</small>${textChips(r.desc)}${btn('accessory:'+i,'Взять аксессуар','goldBtn')}${btn('back','К вариантам','quiet wide')}`,'iteminfo')
}
function apothecary(i,selection=[]){
 const options=potionOptions(s,i),discover=s.potions[i]==='discover'
 if(!options)return false
 const subtitle=discover?'Выберите карту. До конца этого хода она стоит 0 энергии.':'Отметьте карты для сброса. Столько же придёт из колоды.'
 layer(POTIONS[s.potions[i]].name,`<p>${subtitle}</p>${!discover?btn('recast:'+i+':'+selection.join(','),'Перековать · '+selection.length,'goldBtn',selection.length?'':'disabled'):''}`+
 options.map((c,index)=>listing(c,(discover?'unearth:':'mark:')+i+':'+index,'',discover?I('plus'):I(selection.includes(index)?'check':'plus'),!discover)).join(''),'brew')
 layers.at(-1).selection=selection
 return true
}
function droneLine(d){
 const [name,symbol,desc]={attack:['Ударный','sword','урона'],shield:['Щитовой','block','блока'],energy:['Энергетический','energy','энергии на следующий ход']}[d.type]
 return line(icon(symbol),name+(d.mega?' мега-дрон':' дрон'),d.power+' '+desc)
}
function orbit(b){
 return (b.drones||[]).map((d,i)=>`<span class="drone ${d.type}" style="--place:${i}">${d.mega?'★':''}${I(({attack:'sword',shield:'block',energy:'energy'})[d.type])}<b>${d.power}</b></span>`).join('')
}
function bossPanel(){
 const id=bossFor(s),facet=id==='archon'?facetFor(s):null
 layer('Босс акта '+s.act,`<div class="boss-portrait">${enemyArt(id,facet)}</div><h2>${ENEMIES[id].name}</h2>${facet?facetRule(facet):''}<p>${esc(bossLore[id])}</p>${btn('back','К маршруту','goldBtn')}`)
}
function streakBadge(){
 const n=account.profile.streak
 return n>=2?'<span class="win-streak">'+I('fire')+'Серия побед: '+n+'</span>':''
}
function landing(){
 ascension=account.profile.selectedAscension[hero]
 const h=HEROES[hero],r=RELICS[h.relic],active=s&&s.phase!=='result'
 return `<section class="landing scroll">
 <header class="homehead">${btn('stats',logo,'logoBtn')}<span class="grow"></span>${ib('help','help','Как играть')}${soundBtn()}</header>
 <div class="title"><h1 data-text="Шпиль Таверны">Шпиль Таверны</h1>${streakBadge()||banner('HSREGINA EDITION')}</div>
 <div class="showcase">${ib('prev','left','Предыдущий герой','turn')}<div class="fullhero">${sprite('hero',hero)}</div>${ib('next','right','Следующий герой','turn')}</div>
 <div class="hero-tabs">${heroes.map(id=>btn('hero:'+id,sprite('hero',id),'portrait '+(hero===id?'active':''),`aria-label="${HEROES[id].name}" aria-pressed="${id===hero}"`)).join('')}</div>
 <div class="hero-details">
 <h2>${h.name} ${stat('hp',h.hp,'health')}</h2>
 <p>${h.desc}</p>
 ${btn('heroGuide',I('book')+'Как играть за героя'+I('right'),'open-manual')}
 <div class="starter">${btn('relic:'+h.relic,sprite('relic',h.relic)+`<span>${r.name}</span>`,'perk')}${btn('startBrew',potionArt(h.potion),'perk start-brew','aria-label="Стартовое зелье · '+POTIONS[h.potion].name+'"')}${btn('starter',I('deck')+'Колода','perk','aria-label="Стартовая колода"')}</div>
 </div>
 ${dial()}
 <div class="launch">
 ${active?`${btn('resume',I('play')+'Продолжить <small>Этаж '+s.totalFloor+'/'+lastFloor(s)+'</small>','goldBtn')}${btn('new','Новый забег','purpleBtn')}`:`${launch()}${btn('daily',I('daily')+'Забег дня','purpleBtn')}`}
 </div>
 <nav>${btn('codex',I('book')+'Кодекс')}${btn('collection',I('cards')+'Карты')}${btn('top',I('trophy')+'Рейтинг')}${btn('stats',I('stats')+'Профиль')}</nav></section>`
}
const previewBrews=new Set(['thunder','liquidSecond','packBrew','dynamoBrew','stormHeart'])
const relicTitle=()=>`Собранные реликвии (${s.relics.length})`
function showRelics(){
 const rows=s.relics.map(id=>{
  const r=RELICS[id]
  return `<li class="relic-entry"><button type="button" class="relic-row" data-a="relic:${id}"><span class="relic-picture">${relicArt(id)}</span>
   <div class="grow"><h3>${esc(r.name)}</h3><p>${esc(r.desc)}</p></div></button></li>`
 }).join('')
 layer(relicTitle(),rows?'<ul class="relic-list">'+rows+'</ul>':'<p>В этом походе пока нет реликвий.</p>','relic-sheet')
}
function relicEdges(el){
 const last=el.scrollWidth-el.clientWidth
 el.classList.toggle('fade-left',last>1&&el.scrollLeft>1)
 el.classList.toggle('fade-right',last>1&&el.scrollLeft<last-1)
}
const beltObserver=typeof ResizeObserver==='function'
 ?new ResizeObserver(entries=>entries.forEach(e=>relicEdges(e.target))):null
function setupBelt(offset){
 beltObserver?.disconnect()
 const el=root.querySelector('.belt .relics')
 if(!el)return
 if(offset)el.scrollTo({left:offset,behavior:'instant'})
 relicEdges(el)
 beltObserver?.observe(el)
 el.addEventListener('scroll',()=>relicEdges(el),{passive:true})
 // В браузере по ленте можно пройти и обычным колесом мыши.
 el.addEventListener('wheel',event=>{
  if(event.ctrlKey||event.deltaX||!event.deltaY||el.scrollWidth<=el.clientWidth)return
  event.preventDefault()
  el.scrollLeft+=event.deltaY*(event.deltaMode===1?18:event.deltaMode===2?el.clientWidth:1)
 },{passive:false})
}
const scaleText=n=>'×'+Number(n.toFixed(3)).toString().replace('.',',')
function depthButton(){
 const {hp,damage}=endlessRules(s.act)
 return btn('depth',`<b>∞</b><span>${stat('hp',scaleText(hp),'health')}${stat('sword',scaleText(damage),'yellow')}</span>`,
  'shards depth-button',`aria-label="Испытания Глубины · Акт ${s.act} · ХП врагов ${scaleText(hp)}, урон ${scaleText(damage)}"`)
}
function depthTrials(n,r){
 return `<div class="depth-trials glass">
  <div class="depth-numbers">${stat('hp','ХП '+scaleText(r.hp),'health')}${stat('sword','Урон '+scaleText(r.damage),'yellow')}</div>
  ${r.depth?`<b>Испытания Глубины</b>
  <div>${I('block')}<span>Стартовый Блок · ${r.block} у обычных врагов, ${r.eliteBlock} у элиты и боссов</span></div>
  ${r.str?'<div>'+I('str')+'Элита и боссы · Сила +'+r.str+'</div>':''}
  ${r.pressure?'<div>'+I('hp')+'С 3-го хода теряете '+r.pressure+' ХП, каждый следующий ход на '+r.pressure+' больше. Мимо щита и Блока.</div>':''}
  <div>${I('gold')}Цены в Лавке +${Math.round((r.shop-1)*100)}%</div>`:
  '<div>'+I('fire')+(n===3?'На вершине два босса подряд без привала.':'Действуют правила Возвышения XV.')+'</div>'}
  ${r.milestone?'<div class="yellow">'+I('crown')+'Грань Архонта · +500 очков за победу</div>':''}
 </div>`
}
function interlude(){
 const n=s.act+1,r=endlessRules(n),heal=Math.ceil((s.maxHp-s.hp)*r.heal/100)
 return `<section class="view interlude">
  <div class="pass-content scroll">
  <div class="pass-header">${mascot('follow')}
   <div><small>∞ Бесконечный Шпиль</small><h2>Перевал Шпиля</h2><p>Акт ${s.act} пройден. Этаж ${s.totalFloor}</p></div>
  </div>
  <div class="pass-score"><div>Сейчас<b>${plural(score(s),'очко','очка','очков')}</b></div>${I('right')}
   <div>При выходе <strong>+25%</strong><b class="yellow">${plural(exitScore(s),'очко','очка','очков')}</b></div>
  </div>
  <div class="pass-next">${banner('Акт '+n)}<h3>${biomeFor(s,n).name}</h3></div>
  ${depthTrials(n,r)}
  <div class="pass-heal">${I('hp')}При подъёме +${heal} ХП · ${r.heal}% от недостающих</div>
  </div>
  <div class="pass-actions">
   ${btn('climb',I('fire')+'Подняться в Акт '+n,'goldBtn')}
   ${btn('exit',I('trophy')+'Завершить поход и сохранить очки','purpleBtn')}
  </div>
 </section>`
}
function hud(){
 const mode=s.mode==='endless'?depthButton():btn('seal',I(s.shards.length===3?'crown':'relic')+s.shards.length+'/3','shards','aria-label="Печать Таверны"')
 return `<div class="hud"><header>
 ${ib('pause','menu','Меню похода')}
 <div class="meters">${stat('hp','<span class="current-hp">'+s.hp+'</span><small>/'+s.maxHp+'</small>','health')}${stat('gold',s.gold,'yellow')}${stat('floor',s.totalFloor,'ice')}</div>
 ${btn('deck',I('deck')+s.deck.length,'deckcount','aria-label="Колода"')}${soundBtn()}
 </header>
 <div class="belt">${mode}<div class="relics" role="group" aria-label="Реликвии похода">${s.relics.map(id=>btn('relic:'+id,sprite('relic',id),'trinket',`data-relic="${id}" aria-label="${RELICS[id].name}"`)).join('')}</div>
 ${btn('relics',I('collection')+s.relics.length,'relic-count',`aria-label="${relicTitle()}" title="${relicTitle()}" aria-haspopup="dialog"`)}
 <div class="potions${s.reward?.lostPotion?' awaiting-swap':''}">${Array.from({length:potionSlots(s)},(_,i)=>s.potions[i]?btn('potion:'+i,potionArt(s.potions[i]),'bottle '+(pot===i?'on':''),`aria-label="${POTIONS[s.potions[i]].name}"`):`<span class="empty">${I('potion')}</span>`).join('')}</div>
 </div></div>`
}
const mapY=n=>56+88*(15-n.y)
const mapX=n=>48+n.x*69+Math.sin(n.y*1.35+n.x*2)*9
function atlas(){
 if(s.act===4&&s.mode!=='endless')return special()
 if(s.map[0].y===16)return secondBoss()
 const boss=bossFor(s),facet=boss==='archon'?facetFor(s):null
 const next=available(s),track=s.map.filter(n=>s.path.includes(n.id)),cur=track.at(-1)
 const bed=[]
 const paths=s.map.map(n=>n.next.map(id=>{
  const m=s.map.find(v=>v.id===id),x=mapX(n),y=mapY(n),tx=mapX(m),ty=mapY(m)
  const d=`M${x} ${y} C${x} ${y-45} ${tx} ${ty+45} ${tx} ${ty}`
  bed.push(d)
  return `<path data-path-to="${id}" data-path-from="${n.id}" class="${track.includes(n)&&track.includes(m)?'taken':n===cur?'lit':''}" d="${d}"/>`
 }).join('')).join('')
 const nodes=s.map.map(n=>{
  const current=n===cur,live=next.includes(n),done=track.includes(n)
  return btn(live?'node:'+n.id:'nodeInfo:'+n.id,(n.type==='boss'?sprite('enemy',boss,facet):nodeArt(n.type))+(done?I('check'):n.hazard?'<span class="hazard-mark">!</span>':''),
   `node ${n.type}${n.hazard?' hazard':''} ${live?'live':current?'current':done?'visited':n.y<=s.floor?'missed':''}`,`aria-label="${n.hazard?'Засада':names[n.type]} · этаж ${n.y}" style="top:${mapY(n)}px;left:${mapX(n)/3.72}%"`)
 }).join('')
 return `<section class="atlas"><div class="maphead">
 <div><small>${s.mode==='endless'?'∞ Бесконечный Шпиль · Акт '+s.act:(s.mode==='daily'?'Забег дня · ':'')+'Акт '+s.act+' из 3'+(s.ascension?' · Возвышение '+rank[s.ascension]:'')}</small><h2>${biomeFor(s).name}</h2></div>
 ${ib('guide','map','Легенда карты')}</div>
 ${btn('bossPanel',sprite('enemy',boss,facet)+I('crown')+(facet?facets[facet].name:ENEMIES[boss].name)+I('right'),'summit-btn')}
 <div class="scroll route"><div class="trail" data-biome="${biomeId(s)}">
 <svg class="roads" viewBox="0 0 372 1360" preserveAspectRatio="none"><path class="road-bed" d="${bed.join('')}"/><g>${paths}</g></svg>
 ${Array.from({length:15},(_,i)=>`<span class="floor-no" style="top:${mapY({y:i+1})}px">${i+1}</span>`).join('')}
 ${nodes}
 </div></div>
 <div class="mapfoot">${mascot('walk','waist')}<div><b>${s.shards.length===3?'Ключ собран':s.floor?'Выберите путь':'Газуем в Топ-1!'}</b><small>Нажмите на сияющий узел</small></div>${ib('focus','target','Показать доступный путь')}</div>
 </section>`
}
function focusPath(smooth){
 const el=$('.route'),node=$('.node.live')
 if(el&&node)el.scrollTo({top:node.offsetTop-el.clientHeight*.69,behavior:smooth&&motion()?'smooth':'instant'})
}
// Движок отдаёт текст и направления изменений отдельно. Разметка остаётся в интерфейсе.
function cardText(v,brief=false){
 if(!v.parts)return esc(v.desc)
 const html=(brief&&v.briefParts||v.parts).map(({text,change})=>change?
  '<b class="live-num '+(change>0?'up':'down')+'">'+esc(text)+'</b>':esc(text)).join('')
 return brief?html.replace('Перерожд','Пере<wbr>рожд'):html
}
function costStyle(v){
 return v.cost<v.baseCost?' discounted':''
}
function typeMark(type,mode='chip'){
 const label=types[type]
 const attrs=mode==='chip'?'':mode==='medallion'?'aria-hidden="true"':'role="img" aria-label="'+label+'" title="'+label+'"'
 return '<span class="kind-'+mode+'" data-kind="'+type+'" '+attrs+'>'+cardTypeArt(type)+(mode==='chip'?label:'')+'</span>'
}
const handBonus=c=>c.handBuff>0?'<span class="hand-buff">+'+c.handBuff+'</span>':''
const foil=v=>v.rarity==='legendary'||v.gold?'<span class="card-foil" aria-hidden="true"></span>':''
function card(c,mode='mini',live=false,v=cardInfo(c,live?s:undefined,live?enemyFocus:null,spiritFocus)){
 return `<div class="card ${mode} ${v.rarity} ${v.type==='status'?'burnt-status':v.type} ${v.gold?'golden':''}">
 <div class="pip${costStyle(v)}" aria-label="Энергия ${v.cost}${costStyle(v)?' вместо '+v.baseCost:''}">${v.cost}</div><div class="illustration">${mode==='inhand'?sprite('card',c.id):cardArt(c.id)}</div><span class="stone-seat">${jewel(v,'stone')}</span>${jewel(v,'crest')}${foil(v)}
 ${mode==='inhand'&&v.exhaust?'<span class="exhaust-mark" role="img" title="Сжигание" aria-label="Сжигание">'+I('fire')+'</span>':''}
 ${typeMark(v.type,'medallion')}${handBonus(c)}${v.triplet?'<span class="triplet-badge">×2</span>':''}
 <div class="card-title">${v.name.replace('Броне','Броне<wbr>')}${v.gold?' ★':''}</div>
 <div class="card-kind">${typeMark(v.type)}${mode==='full'?'<span class="kind-rarity" aria-label="Редкость '+rarity[v.rarity].toLowerCase()+'">'+rarity[v.rarity]+'</span>':''}</div>
 <div class="card-desc">${cardText(v,mode==='inhand')}</div></div>`
}
function listing(c,cmd,detail='',extra='',live=false,badge='',trade='',v=cardInfo(c,live?s:undefined,live?enemyFocus:null,spiritFocus)){
 return btn(cmd,`<div class="thumbnail">${cardArt(c.id)}${jewel(v)}<i class="${costStyle(v)}">${v.cost}</i></div><div class="grow"><b>${v.name}${v.gold?' ★':''}</b><span class="list-meta">${typeMark(v.type)}${handBonus(c)}${badge}</span><small>${detail||cardText(v)}</small>${trade?'<strong class="trade-quote">'+esc(tradeCaption(trade))+'</strong>':''}</div>${extra}${foil(v)}`,`listcard ${v.rarity} ${v.type==='status'?'burnt-status':v.type} ${v.gold?'upgraded':''}`)
}
function intentButton(i,plan,crowded,trio){
 // На третьей колонке для составного приёма остаются оба значка и числа.
 // Полный текст, включая адресата помощи, доступен по тапу и в aria-label.
 let label=plan.mainLabel
 if(trio){
  if(plan.type==='poison')label='Яд убьёт'
  else if(plan.type==='attack')label=label.replace(' × ','×')
  else if(plan.extras.length&&plan.type==='curse')label=plan.card==='blank'?'Ролл':label
  else if(plan.extras.length&&plan.type!=='skip')label=String(plan.block||plan.value)
 }
 const main='<span class="intent-main">'+I(plan.symbol)+esc(label)+'</span>'
 const extras=plan.extras.map(({effect,value,label})=>{
  const prefix=effect==='gold'?(crowded?'−':'Кража '):['block','shield','str'].includes(effect)?'+':''
  return '<span class="intent-extra" data-effect="'+effect+'" role="img" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+
   I(effect)+prefix+value+'</span>'
 }).join('')
 const classes='intent'+(plan.damage?' danger':'')+(extras?' compound':'')
 return btn('intent:'+i,main+extras,classes,'aria-label="Намерение. '+esc(plan.desc)+'"')
}
function intentDetails(i){
 const e=s.battle.enemies[i],d=ENEMIES[e.id],plan=planFor(s,e)
 const facet=e.id==='archon'?facetFor(s):null
 const title=plan.type==='attack'&&plan.timer!==1?'Атака '+plan.label:plan.label
 const tip=plan.steal?'<p class="theft-tip">'+I('gold')+
  '<span>Заблокируйте весь урон, чтобы не потерять монеты. При победе украденное вернётся с премией.</span></p>':''
 const active=Object.entries(enemyStatuses(e,plan)).filter(([,n])=>n).map(([key,n])=>
  line(icon(key),STATUS[key].name+' · '+statusValue(key,n),STATUS[key].desc)).join('')
 layer(d.name,(s.battle.squad?banner(esc(s.battle.squad)):'')+line(enemyArt(e.id,facet),esc(title),esc(plan.desc),'intent-summary')+
  (facet?facetRule(facet):'')+tip+tagSection(intentTerms(plan,e,s.battle))+(d.desc?'<p>'+esc(d.desc)+'</p>':'')+
  (e.id==='prism'?'<small>'+esc(prismLore)+'</small>':'')+active,'intent-info')
}
function facetState(id,plan,b){
 let cue=''
 if(id==='mirror'&&plan.type==='attack'){
  if(plan.mirrorBroken)cue='Защита сорвана'
  else if(plan.mirrorShield)cue=b.mirrorLast==='attack'?'Теперь Навык':b.mirrorLast==='skill'?'Теперь Атака':'Атака + Навык'
 }
 if(id==='clock'&&plan.timer===1)cue=plan.disarmed?'Залп ослаблен':'Потрачено '+(b.spent||0)+'/3'+I('energy')
 return cue?btn('facet',cue,'status facet-state'):''
}
function statuses(st){
 return Object.entries(st).filter(([,n])=>n!==0).map(([id,n])=>{
  const value=statusValue(id,n)
  return btn('status:'+id,I(id)+value,'status',`data-tone="${STATUS[id].tone}" aria-label="${STATUS[id]?.name||id} ${value}"`)
 }).join('')
}
// Выбор и наведение не меняют исход хода. Пересчитываем после действия.
let protection=null
function defenseDetails(){
 const {defended,shields,blocked,intercepted,losses,attackDamage,lethalDirect}=protection
 const effects=[
  shields&&'Божественный щит отразит <b>'+shields+' '+form(shields,'удар','удара','ударов')+'</b>.',
  intercepted&&'Духи примут на себя <b>'+intercepted+' урона</b>.',
  blocked&&'Блок поглотит <b>'+blocked+' урона</b>.'
 ].filter(Boolean).map(text=>'<p>'+text+'</p>').join('')
 const costs=Object.entries(losses).map(([id,n])=>{
  const name=id==='pressure'?'Давление глубины':CARDS[id]?.name||STATUS[id]?.name||RELICS[id]?.name||'Прямой урон'
  return '<p>'+esc(name)+' · <b class="yellow">−'+n+' ХП</b></p>'
 }).join('')
 const verdict=lethalDirect?'Если закончить ход сейчас, прямой урон убьёт героя. Дополнительный Блок не поможет.':
  defended?'Если закончить ход сейчас, все удары врагов будут отражены.':
  attackDamage?'Если закончить ход сейчас, удары врагов нанесут урон герою.':'До следующего хода удары врагов не отнимут у вас ХП.'
 layer('Защита от атак','<p>'+verdict+'</p>'+effects+
  (costs?banner('Мимо Блока')+costs+'<p>Щит, Блок и духи не останавливают прямой урон.</p>':'')+
  '<p>Защита в конце хода уже учтена. Прогноз обновится после каждого действия.</p>'+
  btn('back','Понятно','goldBtn'))
}
function life(v,cover=null){
 const badge=cover?.defended?btn('defense','✓ '+(cover.directDamage?'От атак':s.hero==='keeper'?'Защищена':'Защищён'),'attack-cover',
  'aria-label="Все удары отражены. Посмотреть прогноз защиты"'):''
 return `<div class="lifebar"><span class="health-trail" style="width:${Math.max(0,v.hp/v.maxHp*100)}%"></span><i style="width:${Math.max(0,v.hp/v.maxHp*100)}%"></i><b>${Math.max(0,v.hp)} / ${v.maxHp}</b>${v.block?stat('block',v.block,'barblock'):''}${badge}</div>`
}
// Во время наведения оставляем захват указателя на исходной кнопке веера.
const handDescription=(v,combo,c)=>types[v.type]+(c.handBuff?' · Усиление +'+c.handBuff:'')+(v.exhaust?' · Сжигание':'')+(combo?' · Комбо готово':'')
let enemyFocus=null
function focusNumbers(index){
 if(index===enemyFocus||busy||!s?.battle||home||!$('.battle'))return
 enemyFocus=index
 // Оставляем прогноз у всех доступных целей. Привязка только к одной нужна при броске карты.
 if(!drag&&selected>=0&&s.battle.hand[selected]?.id==='lastChorus')showForecast(selected,pot,index)
 for(const el of root.querySelectorAll('[data-hand]')){
  const i=+el.dataset.hand,{info:v,combo}=handState(s,i,index,spiritFocus)
  el.classList.toggle('combo-ready',combo)
  el.setAttribute('aria-description',handDescription(v,combo,s.battle.hand[i]))
  el.querySelector('.card-desc').innerHTML=cardText(v,true)
  if(i===selected&&$('.action-text'))$('.action-text').innerHTML=cardText(v)
 }
}
function hoverEnemy(e){
 if(busy||drag||layers.length||!s?.battle||home)return
 const foe=e.target.closest?.('.foe')
 focusNumbers(foe&&!foe.classList.contains('guarded')?+foe.id.slice(3):null)
}
for(const type of ['pointerover','focusin','pointerdown'])root.addEventListener(type,hoverEnemy)
root.addEventListener('pointerleave',()=>{if(!drag)focusNumbers(null)})
root.addEventListener('pointercancel',()=>{if(!drag)focusNumbers(null)})
let spiritFocus=0
function spiritRow(b,choosing){
 if(!b.pack)return ''
 const mult=echoFactor(b)
 const slots=Array.from({length:4},(_,i)=>{
  const d=b.pack[i],label=d?spirits[d.kind].name+' · '+d.hp+' ХП'+(d.reborn?' · Перерождение':''):'Пустое место'
  const body=d?spiritArt(d)+'<span class="beast-hp">'+I('hp')+d.hp+'</span>'+
    (d.reborn?'<span class="beast-reborn">'+I('reborn')+'</span>':'')+
    (d.gold?'<b>★</b>':'')+(leaps(d)?'<i>↗'+leaps(d)+'</i>':''):'<span class="spirit-blank">'+I('pack')+'</span>'
  return btn('spirit:'+i,body,'spirit-slot'+(d&&choosing?' choose':'')+(d&&choosing&&spiritFocus===i?' picked':''),
    'data-slot="'+i+'" aria-label="'+label+'" '+(d?'data-spirit="'+d.sid+'"':'disabled'))
 }).join('')
 return '<div class="spirit-row'+(b.status.goldDen?' den-lit':'')+'">'+btn('mechanic','<b>Стая '+b.pack.length+'/4</b><span>'+I('rattle')+b.rattles+' · ×'+mult+'</span>','spirit-stats','aria-label="Стая духов. Хрипов за бой '+b.rattles+'. Повтор ×'+mult+'"')+slots+'</div>'
}
function viewSpirit(i){
 const b=s.battle,d=b.pack[i]
 if(!d)return
 if(selected>=0&&needsSpirit(CARDS[b.hand[selected].id])){
   spiritFocus=i;buzz();updateSelection();return
 }
 const tags=['pack','rattle',...(d.fused?['twinSpirit']:[]),...(d.reborn?['reborn']:[]),...(leaps(d)?['leaps']:[]),'rattleEcho']
 layer(spirits[d.kind].name+(d.gold?' ★':''),'<div class="spirit-card">'+spiritArt(d)+
  '<div><b>'+stat('hp',d.hp)+stat('sword',huntPower(b,d))+'</b><p>'+(i?'Место в строю · '+(i+1):'Первым примет удар')+'</p>'+
  (d.reborn?stat('reborn','Перерождение'):'')+'</div></div><h3>Хрип ×'+(echoFactor(b)*(d.fused?2:1))+'</h3><p>'+
  spiritInfo(b,d)+'</p><small>'+esc(spiritLore[d.kind])+'</small>'+chips(tags))
}
function packBook(b){
 if(!b.pack)return ''
 return '<p>За бой сработало Хрипов — '+b.rattles+'. Множитель ×'+echoFactor(b)+'. Новым духам от Вожака +'+b.growth+' ХП и урона.</p>'+
  b.pack.map(d=>line(spiritArt(d),spirits[d.kind].name+(d.gold?' ★':'')+' · '+d.hp+' ХП','Удар '+huntPower(b,d)+'. '+spiritInfo(b,d))).join('')+
  chips(['pack','rattle','reborn','rattleEcho','packPower','leaps'])
}
function crewHint(b){
 if(s.hero!=='pirate'||!b.attacks)return 'Выберите карту или смахните вверх'
 const paid=b.compassTurn===b.turn
 if(!paid&&b.doubloons<2)return 'Не хватает Дублонов на снаряжение команды'
 const price=paid?'Команда поможет':'Команда спишет 2 Дублона'
 return price+' в конце хода. Блок +'+s.act*4+', бочек +'+(s.act+1)
}
function fleetBook(b){
 const n=b.spentDoubloons%4
 const watch=!b.attacks?'Нужна атака':b.compassTurn===b.turn?'Снаряжение оплачено':b.doubloons>=2?'Команда потратит 2 Дублона':'Не хватает Дублонов'
 const crew='<p><b>'+watch+'</b>. После атаки в конце хода команда за 2 Дублона даст '+s.act*4+' Блока и взорвёт ещё '+(s.act+1)+(s.act<4?' бочки':' бочек')+'. Если вы уже потратили Дублоны с Компасом, команда снарядится бесплатно.</p>'
 return '<div class="salvo-dial">'+I('gold')+' Дублоны · '+b.doubloons+'<div>'+[0,1,2,3].map(i=>'<b class="'+(i<n?'charged':'')+'"></b>').join('')+'</div>До залпа осталось потратить '+(4-n)+'</div>'+crew+'<p>Каждые 4 потраченных Дублона наносят '+(7+(b.status.salvo||0))+' урона всем врагам. Залпов за бой — '+b.salvos+'. Бочек на палубе — '+b.kegs+'.</p><p>Получено Дублонов — '+b.earnedDoubloons+'. После победы каждые три принесут монету, до 12 за бой.</p>'+chips(['doubloons','salvo','smuggling','kegs'])
}
function handLayout(count){
 // Приподнятая карта занимает целую ширину. Соседи сохраняют видимые цену и тип.
 const expanded=count>=6&&selected>=0&&selected<count-1
 const focusWidth=22
 const spread=expanded?(75-focusWidth)/(count-2):count>=5?75/(count-1):Math.min(25,70/Math.max(1,count-1))
 const offsetAt=i=>expanded?-37.5+i*spread+(i>selected?focusWidth-spread:0):(i-(count-1)/2)*spread
 return {spread,offsetAt}
}
function actionBar(b,chosen,potion){
 const v=chosen?.info??potion
 if(!v)return `<div class="hint">${I('up')}<span>${crewHint(b)}</span></div>${ib('hand','cards','Все карты в руке')}`
 const spirit=v.spirit?(b.pack.length?' → '+spiritNames[b.pack[spiritFocus]?.kind]:' · Нет духов'):''
 const zoom=chosen?btn('zoom',I('search')+'Осмотр','round card-zoom','aria-label="Осмотреть карту и её свойства" title="Открыть карту и теги"'):''
 return `<div><strong>${chosen?typeMark(v.type,'action'):''}${esc(v.name)}${v.gold?' ★':''}${spirit}</strong><small class="action-text">${cardText(v)}</small></div>${zoom}${ib('cancel','close','Отменить выбор')}`
}
function playButtons(b,chosen,potion){
 const v=chosen?.info??potion,aim=v?.target,count=b.hand.length
 const prompt=v?.spirit?'Выберите духа и врага':'Укажите врага'
 return `<div class="mana">${I('energy')}${b.energy}</div>
 ${v?aim?`<span class="targetprompt${chosen?.reason?' unavailable':''}">${chosen?.reason||prompt}</span>`:btn('cast',potion?'Применить':chosen.reason||(cardOptions(s,selected)?'Выбрать':'Сыграть'),'goldBtn',chosen?.reason?'disabled':''):`<span class="dim">${count} / 10 в руке</span>`}
 ${btn('end','Конец хода','endbtn',endGuard.blocked(b)?'disabled':'')}`
}

// Переключение выбора не меняет ни колоду, ни состояние противников.
// Сохраняем исходные кнопки, захват указателя, SVG и ход CSS-анимаций.
function updateSelection(){
 const b=s?.battle,hand=root.querySelector('.hand')
 if(!b||!hand||currentPage()!=='battle')return render()
 focusNumbers(null)
 const chosen=selected>=0?handState(s,selected,enemyFocus,spiritFocus):null,potion=POTIONS[s.potions[pot]]
 const v=chosen?.info??potion
 const {spread,offsetAt}=handLayout(b.hand.length)
 hand.classList.toggle('packed',spread<10)
 hand.style.setProperty('--peek',spread+'cqw')
 for(const el of hand.querySelectorAll('[data-hand]')){
  const i=+el.dataset.hand,offset=offsetAt(i)
  el.classList.remove('aim-source')
  if(i===selected&&!el.classList.contains('chosen'))flashFoil(el)
  el.classList.toggle('chosen',i===selected)
  el.style.setProperty('--dx',offset+'%')
  el.style.setProperty('--dy',offset*offset*.009+'px')
  el.style.setProperty('--rot',offset*.117+'deg')
 }
 for(const foe of root.querySelectorAll('.foe')){
  const valid=canTarget(s,+foe.id.slice(3))
  foe.classList.toggle('guarded',!!v?.target&&!valid)
  foe.classList.toggle('aim',!!v?.target&&!chosen?.reason&&valid)
 }
 for(const el of root.querySelectorAll('[data-spirit]')){
  el.classList.toggle('choose',!!v?.spirit)
  el.classList.toggle('picked',!!v?.spirit&&spiritFocus===+el.dataset.slot)
 }
 for(const el of root.querySelectorAll('.potions .bottle'))el.classList.toggle('on',el.dataset.a==='potion:'+pot)
 if(s.hero==='keeper')root.querySelector('.self .mechanic').lastChild.textContent=chosen?(b.triplets[v.id]||0)+'/3':'Триплет'
 root.querySelector('.actionbar').innerHTML=actionBar(b,chosen,potion)
 root.querySelector('.rowplay').innerHTML=playButtons(b,chosen,potion)
 if(v)showForecast(selected,pot)
 else clearForecast()
 updateBack()
}
function battle(){
 const cover=protection??=defenseForecast(s)
 const warning=cover.directDamage?btn('defense','−'+cover.directDamage+' ХП мимо Блока'+
  (cover.lethalDirect?' · Гибель ':' ')+I('help'),cover.lethalDirect?'direct-loss lethal':'direct-loss'):''
 const b=s.battle,cards=b.hand.map((_,i)=>handState(s,i,enemyFocus,spiritFocus))
 const chosen=cards[selected],potion=POTIONS[s.potions[pot]],v=chosen?.info??potion
 const aim=v?.target, living=b.enemies.filter(e=>e.hp>0).length
 const foes=b.enemies.map((e,i)=>{
  if(e.hp<=0)return ''
  const plan=planFor(s,e),enemy=ENEMIES[e.id]
  const facet=e.id==='archon'?facetFor(s):null
  const phase=enemy.second?' · '+(e.phase===2?'II':'I'):''
  const name=facet?`<span>Архонт${phase} · ${e.layers||0}/${e.phase===1?4:3}</span><strong>${facets[facet].name}</strong>`:enemy.name+phase
  return `<section id="foe${i}" data-rank="${enemy.type}" ${facet?'data-facet="'+facet+'"':''} class="foe ${aim&&!canTarget(s,i)?'guarded':''} ${aim&&!chosen?.reason&&canTarget(s,i)?'aim':''}">
   ${intentButton(i,plan,living>1,living===3)}
   ${btn('target:'+i,sprite('enemy',e.id,facet),'creature',`aria-label="${enemy.name}"`)}
   <div class="foename">${name}</div>
   ${life(e)}<div class="statuses">${facet?facetState(facet,plan,b):''}${statuses(enemyStatuses(e,plan))}</div>
  </section>`
 }).join('')
 const count=b.hand.length
 const {spread,offsetAt}=handLayout(count)
 const hand=b.hand.map((c,i)=>{
  const offset=offsetAt(i)
  const {info,className,reason,combo}=cards[i]
  return btn('select:'+i,card(c,'inhand',true,info),className+(selected===i?' chosen':''),`aria-description="${handDescription(info,combo,c)}" aria-label="${esc(info.name)}${info.triplet?' · Триплет, дважды':''}${reason?' · '+reason:''}" style="--dx:${offset}%;--rot:${offset*.117}deg;--dy:${offset*offset*.009}px;--z:${i+1}" data-hand="${i}"`)
 }).join('')
 const counter=s.hero==='murloc'?tideGauge(b):s.hero==='dragon'?drakeGauge(b):s.hero==='pirate'?b.doubloons+' · '+b.spentDoubloons%4+'/4'+(b.kegs?' · '+b.kegs+' боч.':''):b.pack?b.pack.reduce((sum,d)=>sum+huntPower(b,d),0):s.hero==='mech'?((b.drones||[]).length+'/5'):s.hero==='keeper'?(chosen?`${b.triplets[v.id]||0}/3`:'Триплет'):`${b.chain%3}/3`
 return `<section class="battle${s.hp*4<s.maxHp?' critical':''}${b.pack?' with-pack':''}${cover.defended?' defended':''}">
 <div class="turnhead">${btn('log',I('clock')+'Ход '+b.turn,'turnlog','aria-label="Журнал боя, ход '+b.turn+'"')}<span>${b.hazard?'Засада':b.empowered?'Усиленная элита':names[s.history.at(-1)?.type]||'Бой'} · ${s.act}.${s.floor}</span>${btn('dictionary',I('book')+'Словарь','dictionary-btn')}${ib('help','help','Правила боя')}</div>
 <div class="enemyrow many${living}">${foes}</div>
 ${spiritRow(b,v?.spirit)}
 <div class="player">
 <div id="fighter">${sprite('hero',s.hero)}${orbit(b)}</div>
 <div class="self"><b>${HEROES[s.hero].name}</b>${life({...s,block:b.block},cover)}
 <div class="statuses">${btn('mechanic',I(s.hero==='murloc'?'tide':s.hero==='dragon'?(b.form==='fire'?'fire':'shield'):s.hero==='pirate'?'gold':b.pack?'sword':s.hero==='keeper'?'star':s.hero==='chrono'?'lightning':s.hero==='mech'?'settings':'poison')+counter,'status mechanic'+(s.hero==='murloc'?' tide-meter':s.hero==='dragon'?' drake-meter':''),'aria-label="Памятка героя · '+guideLabels[s.hero]+' · '+counter+'"')}${statuses(b.status)}</div>${warning}</div>
 </div>
 <div class="actionbar">${actionBar(b,chosen,potion)}</div>
 <div class="rowplay">${playButtons(b,chosen,potion)}</div>
 <div class="hand ${count>=5?'fan':''}${count>=6?' dense':''}${spread<10?' packed':''}" style="--peek:${spread}cqw">${hand||'<p class="dim">Рука пуста</p>'}</div>
 <div class="piles">
 ${btn('pile:draw',`${backArt(look(account.profile,'back'))} Добор ${b.draw.length}`)}
 ${btn('pile:exhaust',I('fire')+b.exhaust.length,'','aria-label="Сожжено"')}
 ${btn('pile:powers',I('star')+b.powers.length,'','aria-label="Таланты"')}
 ${btn('pile:discard','Сброс '+b.discard.length+I('discard'))}</div>
 </section>`
}


const synergyBadge=(profile,id)=>profile.matches(CARDS[id])?'<span class="synergy-badge">✦ В ваш билд</span>':''
function rewardOffer(c,i,profile){
 const zoom=ib('offer:'+i,'search','Осмотреть карту «'+CARDS[c.id].name+'» и её свойства','reward-zoom')
 return '<div class="reward-row">'+listing(c,'claim:'+i,'',I('plus'),false,synergyBadge(profile,c.id))+zoom+'</div>'
}
function reward(){
 const r=s.reward,profile=draftWeights(s)
 if(r.escaped)return `<div class="scroll view prize">${counterScene(s,{title:'Карманник сбежал',detail:'В другой раз перехватим!'})}${btn('leave','К карте','goldBtn')}</div>`
 return `<div class="scroll view prize">
 ${counterScene(s,{title:s.floor>=15?'Акт пройден!':'Победа!',detail:stat('gold','+'+r.gold,'yellow')})}
 ${r.shard?line(icon('relic'),'Осколок элиты','Часть Печати Таверны получена.','earned'):''}
 ${r.infinityShard?line(icon('relic'),'Осколок Бесконечности','Максимум ХП +8 и 75 монет вместо реликвии.','earned'):''}
 ${r.relic?btn('relic:'+r.relic,line(relicArt(r.relic),RELICS[r.relic].name,RELICS[r.relic].desc),'glass wide'):''}
 ${potionReward(s)}
 ${banner(s.floor>=15&&r.cards.every(c=>CARDS[c.id].rarity==='legendary')?'Выберите легендарную карту':'Выберите одну карту')}
 ${r.cards.map((c,i)=>rewardOffer(c,i,profile)).join('')}
 ${btn('leave','Пропустить награду','quiet wide')}</div>`
}
const goods=({type,id})=>type==='card'?cardInfo(id):type==='relic'?RELICS[id]:POTIONS[id]
const artFor=({type,id})=>type==='card'?cardArt(id):type==='relic'?relicArt(id):potionArt(id)
const shopGold=g=>g.type==='card'&&(!!g.gold||!g.sold&&goldenWindow(s))
function product(g,i,profile){
 const v=shopGold(g)?cardInfo({id:g.id,gold:true}):goods(g)
 const frozen=s.frozenShopItem?.type===g.type&&s.frozenShopItem.id===g.id
 const badge=!g.sold&&(frozen||g.reserved)?'<span class="ice-label">'+I('ice')+(frozen?'Заморожено':'Отложено для вас')+'</span>':''
 const label=frozen?'Снять заморозку':'Отложить до следующей Лавки'
 const freeze=g.sold?'':btn('freeze:'+i,I('ice'),'round store-freeze',
  'aria-pressed="'+frozen+'" aria-label="'+label+' · '+esc(v.name)+'" title="'+label+'"')
 const price=g.sold?stat('check','Взято','earned'):stat('gold',g.price,s.gold>=g.price?'yellow':'health')
 const preview=g.type==='card'?ib('compare:'+i,'search','Посмотреть карту «'+v.name+'» и улучшение ★','store-zoom'):''
 const tools='<div class="store-tools">'+price+preview+freeze+'</div>'
 const cls=(g.sold?' sold':'')+(frozen?' frozen':'')
 if(g.type!=='card'){
  const detail=line(artFor(g),v.name,badge+esc(v.desc))
  return '<div class="stock-row'+cls+'">'+btn('item:'+i,detail,'service',g.sold?'disabled':'')+tools+'</div>'
 }
 const mana=stat('energy',v.cost,'shop-energy')
 const title=types[v.type]+' · '+v.cost+' эн.'
 const art='<span class="thumbnail">'+cardArt(g.id)+jewel(v)+'<span class="mana-medallion" aria-label="'+v.cost+' энергии">'+mana+'</span></span>'
 const caption='<span class="grow"><b>'+v.name+(v.gold?' ★':'')+'</b><span class="shop-details"><span class="shop-meta" aria-label="'+title+'">'+typeMark(v.type)+mana+'</span>'+(g.sold?'':synergyBadge(profile,g.id))+badge+'</span><small>'+esc(v.desc)+'</small></span>'
 return '<div class="store-row '+v.rarity+' '+(v.type==='status'?'burnt-status':v.type)+cls+'" data-store="'+i+'">'+
  btn('item:'+i,art+caption,'store-item')+tools+foil(v)+'</div>'
}
function shopPreview(i,gold=shopGold(s.shop.items[i])){
 const g=s.shop.items[i],c={id:g.id,gold},v=cardInfo(c)
 const other=cardInfo({id:g.id,gold:!gold})
 const label=gold?'Обычная версия':'Золотая версия ★'
 const rich=s.gold>=g.price
 const cost=g.sold?'Карта уже в колоде':!rich?'Не хватает монет':(shopGold(g)?'Купить ★ за ':gold?'Купить обычную за ':'Купить за ')+stat('gold',g.price)
 const control=(name,up)=>btn('version:'+i+':'+Number(up),name,up===gold?'active':'','aria-pressed="'+(up===gold)+'"')
 layer(v.name,'<div class="tabs editions">'+control('Обычная',false)+control('Золотая ★',true)+'</div>'+
  card(c,'full')+
  btn('buy:'+i,cost,'goldBtn',g.sold||!rich?'disabled':'')+
  cardChips(c,s.hero)+
  '<div class="upgrade"><b>'+label+' · '+other.cost+' эн.</b><div>'+esc(other.desc)+'</div></div>','cardinfo store-info')
}
function marketActions(){
 const price=rerollPrice(s),enabled=canReroll(s)
 const cost=price?price+' '+form(price,'монета','монеты','монет'):'бесплатно'
 const reason=s.gold<price?'Не хватает монет':!enabled?'Нет товаров для замены':'Замороженный товар останется на месте'
 const roll=btn('reroll',I('reroll')+'<span>Обновить витрину</span>'+stat('gold',price,s.gold<price?'health':'yellow'),
  'market-roll','aria-label="Обновить витрину · '+cost+'" title="'+reason+'"'+(enabled?'':' disabled'))
 return '<div class="market-actions">'+roll+btn('leave','К карте'+I('right'),'purpleBtn','aria-label="Вернуться на карту"')+'</div>'
}
function shop(){
 const m=s.shop,rm=m.removal,profile=draftWeights(s)
 const held=s.frozenShopItem
 const marked=m.items.findIndex(g=>!g.sold&&(held?g.id===held.id&&g.type===held.type:g.reserved))
 const notice=marked<0?'':btn('locate:'+marked,I('ice')+'<span>'+(held?'До следующей Лавки':'С прошлой Лавки')+' · '+esc(goods(m.items[marked]).name)+'</span>'+I('search'),'market-mark')
 return `<div class="scroll view shop">
 ${counterScene(s,{title:'Лавка Леди HSRegina',pose:shopPose,phrase:phrase||biomeAside(s,'shop')||'Подкрутку заказывали?'})}
 ${s.mode!=='endless'&&!s.shards.includes('shop')?btn('shard',line(icon('relic'),'Осколок лавки','Часть Печати Таверны')+stat('gold',shardPrice(s),'yellow'),'service glass wide shardshop',canShard(s)?'':'disabled'):''}
 ${btn('remove',line(icon('trash'),'Убрать карту',rm==null?'Услуга оказана':'Один раз за визит')+(rm==null?I('check'):stat('gold',rm,'yellow')),'service glass wide',rm==null||s.gold<rm||s.deck.length<=1?'disabled':'')}
 ${m.items.map((g,i)=>`${m.items[i-1]?.type!==g.type?banner({card:goldenWindow(s)?'Карты · первая покупка ★':'Карты',relic:'Реликвии',potion:'Зелья'}[g.type])+(g.type==='potion'?fullBelt(s):''):''}
 ${product(g,i,profile)}`).join('')}
 </div><div class="sticky shop-footer">${notice}${marketActions()}</div>`
}
function rest(){
 const amount=restAmount(s),[question,answer]=fireside(s.hero,s.act,s.floor,s)
 return `<div class="scroll view encounter campfire"><div class="sceneicon">${nodeArt('rest')}</div>${banner('Беседы у огня')}<h2>Привал в Таверне</h2>
 <div class="camp-lines"><div><span>${mascotArt(s.act===3?'sad':'love','face')}</span><p><b>Леди HSRegina</b>${esc([biomeAside(s,'rest'),question].filter(Boolean).join(' '))}</p></div>
 <div><p><b>${HEROES[s.hero].name}</b>${esc(answer)}</p><span>${heroArt(s.hero)}</span></div></div>
 ${btn('rest',line(icon('hp'),'Отдохнуть',s.hp===s.maxHp?'Здоровье уже на максимуме':`Вернуть ${Math.min(amount,s.maxHp-s.hp)} здоровья · ${(s.relics.includes('pillow')?45:30)-(rule(s,'camp')?10:0)}% от максимума`),'glass option wide',s.hp===s.maxHp&&s.deck.some(c=>!c.gold)?'disabled':'')}
 ${btn('forge',line(icon('star'),'Выковать золотую карту','Улучшить одну карту до конца забега.'),'glass option wide',s.deck.some(c=>!c.gold)?'':'disabled')}
 ${canShard(s)?btn('shard',line(icon('relic'),'Взять осколок огня','Заменяет отдых и ковку. Часть Печати Таверны.'),'glass option wide shardshop'):''}
 ${s.relics.includes('kettle')?'<p>Чайник дополнительно восстановит 6 здоровья.</p>':''}</div>`
}
function eventCodex(id){
 const e=EVENTS[id]
 return btn('eventLore:'+id,line(eventArt(id),e.name,(e.biome?BIOMES[e.biome].name:'Акт '+e.act)+(e.rare?' · Редкая встреча':'')+' · '+e.lore)+I('right'),'service wide codex-event')
}
function eventLore(id){
 const e=EVENTS[id]
 if(!e||!tale.events?.includes(id))return
 layer(e.name,`<div class="event-scene">${eventSceneArt(id)}</div>${banner((e.biome?BIOMES[e.biome].name:'Акт '+e.act)+(e.rare?' · Редкая встреча':''))}
 <p>${esc(e.lore)}</p><p>${esc(e.desc)}</p>
 ${e.options.filter(o=>o.effect).map(o=>line(o.hero?heroArt(o.hero):icon('book'),esc(o.label),esc(o.hero?HEROES[o.hero].name+' · '+o.desc:o.desc))).join('')}`)
}
function eventSelection(value=''){
 const [cards,slot,build]=value.split('~')
 return {targets:cards?cards.split(',').map(Number):[],potionIndex:slot?Number(slot):undefined,build:build||undefined}
}
function eventPicker(i,encoded){
 if(!canChoose(s,i))return
 const {indices,count,kind,drink,potionIndices,builds:paths}=eventTargets(s,i),opt=EVENTS[s.event.id].options[i]
 const {targets:selected,potionIndex,build}=eventSelection(encoded)
 const step=(cards,slot=potionIndex,branch=build)=>'eventCard:'+i+':'+[cards.join(','),slot,branch].join('~')
 const desc='<p>'+esc(opt.desc)+'</p>'
 const quote=(cards,slot=potionIndex)=>eventQuote(s,i,cards,slot).label
 const result=quote(selected)
 if(drink&&potionIndex===undefined){
  layer(opt.label,desc+banner('Какое зелье отдать?')+s.potions.map((id,j)=>
   btn(step(selected,j),line(potionArt(id),POTIONS[id].name,POTIONS[id].desc+
     (quote(selected,j)?'<br><strong class="yellow">'+esc(quote(selected,j))+'</strong>':'')),'glass service wide',potionIndices.includes(j)?'':'disabled')).join(''))
  return
 }
 const payment=drink?line(potionArt(s.potions[potionIndex]),'Отдать · '+POTIONS[s.potions[potionIndex]].name,'С пояса исчезнет один флакон.'):''
 if(selected.length<count){
  const list=indices.filter(index=>!selected.includes(index))
  layer(opt.label,desc+payment+
   (selected.length?'<p class="yellow">Уже выбрано · '+esc(selected.map(index=>CARDS[s.deck[index].id].name).join(', '))+'</p>':'')+
   banner(count===1?'Выберите карту':'Карта '+(selected.length+1)+' из '+count)+
   list.map(index=>{
     const picks=[...selected,index],offer=quote(picks)
     return listing(s.deck[index],step(picks),'',I('plus'),false,'',offer)
    }).join(''))
  return
 }
 if(paths&&!build){
  const {hint,rows}=specialization(buildSummary(s),paths)
  layer(opt.label,desc+banner('Выберите направление')+hint+rows.map(({key,style,match,tally})=>{
   const examples=byBuild[key].filter(c=>!c.token&&!c.unlock)
   const sample=examples.slice(0,2).map(c=>'«'+c.name+'»').join(' или ')
   const main=btn(step(selected,potionIndex,key),line(cardArt(examples[0].id),buildName(key),
    match+tally+'<span class="branch-sample">Например, '+sample+'</span>'),'glass service wide '+style)
   return `<div class="choice-with-zoom event-choice-row build-option">${main}${ib('previewBuild:'+key,'search','Посмотреть карты направления «'+buildName(key)+'»','choice-zoom event-zoom')}</div>`
  }).join(''))
  return
 }
 const action={copy:'Копировать',goldcopy:'Создать копию ★',convert:'Преобразовать',cull:'Отдать',cleanbad:'Очистить',cleanse:'Сжечь',temper:'Улучшить',upgrade:'Улучшить ★',drink:'Обменять',specialize:'Преобразовать'}[kind]
 layer(opt.label,desc+payment+selected.map(index=>listing(s.deck[index],'look:deck:'+index)).join('')+
  (buildName(build)?banner('Направление · '+buildName(build)):'')+
  (result?'<p class="trade-quote final" aria-live="polite">'+esc(tradeCaption(result))+'</p>':'')+
  btn('eventApply:'+i+':'+encoded,result?'Подтвердить':action,'goldBtn')+btn('back','Изменить выбор','quiet wide'))
}
function eventPreviews(o){
 const tokens=(o.effect||'').split(/[|\s]+/).filter(Boolean).map(t=>t.replace(/[0-9]/g,''))
 const found=[],seen=new Set()
 for(const raw of tokens){
  const gold=raw.startsWith('gild')&&CARDS[raw.slice(4)]
  const cid=gold?raw.slice(4):CARDS[raw]?raw:null
  if(cid&&!seen.has('c:'+cid)){
   seen.add('c:'+cid)
   found.push({cmd:'previewCard:'+cid+':'+(gold?1:0),label:'Осмотреть карту «'+CARDS[cid].name+(gold?' ★':'')+'»'})
  }else if(POTIONS[raw]&&!seen.has('p:'+raw)){
   seen.add('p:'+raw)
   found.push({cmd:'brew:'+raw,label:'Осмотреть зелье «'+POTIONS[raw].name+'»'})
  }else if(raw==='bossgift'&&s?.hero&&!seen.has('r:starter')){
   const rid=HEROES[s.hero].relic;seen.add('r:starter')
   found.push({cmd:'relic:'+rid,label:'Осмотреть реликвию «'+RELICS[rid].name+'»'})
  }else if(RELICS[raw]&&!seen.has('r:'+raw)){
   seen.add('r:'+raw)
   found.push({cmd:'relic:'+raw,label:'Осмотреть реликвию «'+RELICS[raw].name+'»'})
  }
 }
 return found
}
function eventOption(o,i){
 if(o.hero&&o.hero!==s.hero)return ''
 const cmd=eventTargets(s,i)?'eventPick:':/duel|challenge/.test(o.effect)?'eventDuel:':'choose:'
 const tag=o.hero?'<span class="hero-answer">'+I('star')+HEROES[o.hero].name+'</span>':''
 const main=btn(cmd+i,`<div class="grow">${tag}<b>${esc(o.label)}</b><small>${esc(o.desc)}</small></div>${I(cmd==='eventDuel:'?'sword':'right')}`,'glass option wide'+(o.hero?' class-choice':''),canChoose(s,i)?'':'disabled')
 const previews=eventPreviews(o)
 if(!previews.length)return main
 return `<div class="choice-with-zoom event-choice-row">${main}${previews.map(p=>ib(p.cmd,'search',p.label,'choice-zoom event-zoom')).join('')}</div>`
}
function lootLabel(item){
 if(item.change==='removed')return item.type==='card'?'Удалено из колоды':item.type==='potion'?'Зелье потрачено':RELICS[item.id].starter?'Отдано за обмен':'Реликвия израсходована'
 if(item.change==='upgraded')return 'Улучшено до ★'
 if(item.type==='potion')return 'Зелье на поясе'
 if(item.type==='relic')return 'Реликвия получена'
 const type=CARDS[item.id].type
 return type==='curse'?'Получено проклятие':type==='status'?'Получен статус':'Добавлено в колоду'
}
function eventDrop(item,index,loot){
 const isCard=item.type==='card'
 const def=isCard?CARDS[item.id]:goods(item),label=lootLabel(item)
 const tone=item.change==='removed'?'removed':item.change==='upgraded'?'upgraded':
  isCard&&['curse','status'].includes(def.type)?'cursed':'added'
 const count=loot.length>1?`<small>${index+1} / ${loot.length}</small>`:''
 const title=`<span class="drop-head">${count}<b>${label}</b><span class="drop-zoom">${I('search')}</span></span>`
 const body=isCard?card(item,'full'):`<span class="drop-item"><span class="drop-art">${artFor(item)}</span>
 <span class="grow"><b>${esc(def.name)}</b><span>${esc(def.desc)}</span></span></span>`
 return btn('loot:'+index,title+body,'event-drop '+tone,`aria-label="${label} · ${esc(def.name)}. Подробнее"`)
}
function inspectDrop(index){
 const item=s.event?.loot?.[index]
 if(!item||s.event.outcome===null)return
 if(item.type==='card')return inspect(item)
 const v=goods(item)
 layer(v.name,`<div class="sceneicon">${artFor(item)}</div>${banner(lootLabel(item))}<p>${esc(v.desc)}</p>${textChips(v.desc)}`,'iteminfo')
}
function eventRoom(){
 const {id,outcome,loot=[]}=s.event,e=EVENTS[id]
 const head=`<header class="event-head act-${s.act}${e.rare?' rare-meeting':''}">
 <div class="event-caption"><small>${e.rare?'Редкая встреча':'Событие'} · Акт ${s.act}</small>
 <h2>${esc(e.name)}</h2></div>
 <div class="event-scene">${eventSceneArt(id)}</div></header>`
 if(outcome!==null){
  const drops=loot.length?`<div class="event-loot" aria-label="Итоги выбора">${loot.map(eventDrop).join('')}</div>`:''
  return `<div class="scroll view encounter comic-event resolved">${head}<div class="outcome" role="status">${esc(outcome)}</div>${loot.some(x=>x.type==='potion'&&x.change!=='removed')?fullBelt(s):''}${drops}</div>
   <div class="sticky">${btn('continue','Продолжить'+I('right'),'goldBtn')}</div>`
 }
 return `<div class="scroll view encounter comic-event">${head}<p>${esc(e.desc)}</p>${e.biome&&e.aside?'<p class="lady-aside"><b>Леди HSRegina</b> · '+esc(e.aside)+'</p>':''}${fullBelt(s)}
 ${e.options.map((o,i)=>({o,i})).sort((a,b)=>Number(!!b.o.hero)-Number(!!a.o.hero))
   .map(({o,i})=>eventOption(o,i)).join('')}</div>`
}
function plural(n,one,few,many){
 return n+' '+(n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?few:many)
}
function results(){
 const level=newLevel(s),t=s.stats
 const title=s.exitedSafely?'Выход с трофеем':s.trueEnding?'Истинный финал':s.won?'Шпиль покорён!':'Поход окончен'
 return `<section class="scroll view results"><div class="result-brand">${logo}${streakBadge()}</div>
 <div class="outcome-pose">${mascot(s.won?'victory-wheel':'sad','full')}</div>
 ${banner(s.mode==='endless'?'∞ Бесконечный Шпиль · Акт '+s.act:s.mode==='daily'?'Забег дня · '+s.date:'Обычный поход'+(s.ascension?' · '+rank[s.ascension]:''))}
 <h1 data-text="${title}">${title}</h1>
 <p>${HEROES[s.hero].name} · ${styles[look(account.profile,'title')][1]}</p>
 <div class="metrics"><div><b>${s.totalFloor}/${lastFloor(s)}</b>Этаж</div><div><b class="yellow">${score(s)}</b>${s.exitedSafely?'Очки с +25%':'Очки'}</div><div><b>${t.fights}</b>Победы</div></div>
 <div class="resultlinks">${btn('deck',I('deck')+plural(s.deck.length,'карта','карты','карт'))}${btn('relics',I('relic')+plural(s.relics.length,'реликвия','реликвии','реликвий'))}</div>
 <div class="result-actions">${btn('home',I('home')+'В Таверну','goldBtn')}${btn('top',I('trophy')+'Рейтинг','purpleBtn')}</div>
 ${level?'<section class="rise-toast"><strong>'+level.name+'</strong><b>'+I('fire')+level.level+'</b><small>'+level.text+'</small></section>':''}
 <div class="result-social">${btn('challenge',I('sword')+'Вызвать друга')}${btn('download',I('download')+'Скачать PNG')}${btn('share',I('share')+'Поделиться')}</div>
 ${feedbackButton()}
  ${account.unlocked?.length?btn('stats','Открыто · '+account.unlocked.map(k=>account.profile.badges[k]).join(', '),'earned'):''}<small id="sync">${dirty()}</small></section>`
}
const currentPage=()=>cut()?'scene':home?'home':s.phase
const updatePages=new Set(['home','map','result'])
let active=false,foundVersion=''
const checkUpdate=createUpdateCheck(version=>{
 foundVersion=version
 if(updatePages.has(stage.dataset.page))showUpdate()
})
function showUpdate(){
 const short=foundVersion.replace(/\.0$/,'')
 root.insertAdjacentHTML('beforeend',`<aside class="update-notice" role="status">
  <span>Вышло обновление <b>v${short}</b></span>
  ${btn('applyUpdate','Обновить')}${btn('dismissUpdate','×','','aria-label="Скрыть обновление"')}
 </aside>`)
}
const pageMarkup=page=>page==='scene'?scene():page==='home'?landing():page==='result'?results():hud()+({gift:roadGift,battle,shop,rest,accessory,map:atlas,reward,event:eventRoom,interlude}[page])()
function teachHero(){
 if(currentPage()!=='battle')return
 closeAll()
 dismissMix()
 coach(stage,root,account.profile,heroLessons(s.hero),()=>persist(true))
}
function teach(page,manual=false){
 const profile=account.profile
 if($('.coach'))return
 if(manual){
  closeAll()
  dismissMix()
  restartTutorial(profile)
  persist(true)
 }
 const shard=!!$('.shardshop')||!!($('.node.live.elite')&&canShard(s,'elite'))
 const plan=lessons(profile,page,s?.hero||hero,shard,manual,s)
 if(!plan.length){
  if(manual)layer('Обучение включено','<p>На карте подсветятся пути. В бою разберём карты, намерения врага и приёмы героя. Подсказки можно пропустить или заново включить в настройках.</p>'+btn('back','Понятно','goldBtn'))
  return
 }
 const legend=plan.some(step=>step.id==='rooms')?['fight','event','shop','rest','elite'].map(id=>'<span>'+nodeArt(id)+names[id]+'</span>').join(''):''
 coach(stage,root,profile,plan,()=>persist(true),'<div class="coach-key">'+legend+'</div>',manual?null:s)
}
function announceBiome(){
 if(!enteringBiome||currentPage()!=='map'||$('.coach'))return
 enteringBiome=false
 sound('biome',biomeId(s))
 showBiome(biomeFor(s))
}
function advanceCoach(skip){
 $('.coach')?.advance(skip)
 announceBiome()
}
function render(prepared){
 if(telegramRequired)return
 finishEffects()
 enemyFocus=null
 const page=currentPage(), changed=previous!==page
 if(page!=='battle')protection=null
 const shopView=!changed&&page==='shop'?$('.shop'):null
 const scroll=shopView?.scrollTop||0
 const oldBar=shopView?.querySelector('.comic-counter')?.offsetHeight||0
 const offset=!changed?$('.relics')?.scrollLeft:0
 const route=themeRoute(page)
 updateTheme(page,route)
 if(route?.act)document.documentElement.dataset.biome=biomeId(route)
 else delete document.documentElement.dataset.biome
 // Кэш пейзажа не должен удерживать весь предыдущий экран вместе с узлами.
 if(stage.dataset.page==='map')root.querySelector('.map-scenery')?.remove()
 if(changed)mountGarlands(stage)
 stage.dataset.page=page
 root.innerHTML=prepared??pageMarkup(page)
 mountSprites(root)
 if(updatePages.has(page)){
  if(foundVersion)showUpdate()
  else if(changed&&active)void checkUpdate()
 }
 ambient(page,route)
 if(page==='battle'&&changed)deal(s)
 if(page==='battle'&&(selected>=0||pot>=0))showForecast(selected,pot)
 previous=page
 if(page==='map'){mountMapArt();focusPath(false)}
 if(changed&&page==='reward')showRewards()
 if(changed&&page==='result'){
  if(!s.won)sound('defeat')
  sound('mascot',s.won?'victory-wheel':'sad')
  showScore(score(s),recordScore||!!newLevel(s))
 }
 if(page==='battle'&&protection?.defended&&guardedTurn.get(s.battle)!==s.battle.turn){
  guardedTurn.set(s.battle,s.battle.turn)
  sound('fullGuard')
 }
 if(page==='scene'||page==='shop'||changed&&page==='reward'){
  const reaction=root.querySelector('.comic-mascot [data-pose]')
  if(reaction)sound('mascot',reaction.dataset.pose)
 }
 if(page==='scene'&&motion())$('.cinema').animate([{opacity:.5,transform:'translateY(4px)'},{opacity:1,transform:'none'}],210)
 if(page==='shop'){
  // При смене позы хозяйки удерживаем просмотренный товар на прежней высоте.
  const newBar=$('.shop .comic-counter').offsetHeight
  $('.shop').scrollTop=scroll+(oldBar&&scroll>=oldBar?newBar-oldBar:0)
 }
 setupBelt(offset)
 // После добора или розыгрыша на том же экране впервые могут появиться помехи и дебаффы.
 if((changed||page==='battle')&&!home&&!cut())teach(page)
 announceBiome()
 if(changed&&motion())root.animate([{opacity:.55},{opacity:1}],220)
 updateBack()
}
async function runAction(action){
 if(action.type==='end'&&(busy||endGuard.blocked(s?.battle)))return
 const old=s.phase,inventory={phase:old,hp:s.hp,gold:s.gold,relics:[...s.relics],potions:[...s.potions]}
 const forging=action.type==='forge'?{...s.deck[action.index]}:null
 if(!forging&&old!=='battle'&&motion()){
   if(action.type==='node')closeAll()
   busy=true
   try{await beforeTravel(s,action)}finally{busy=false}
 }
 const animate=old==='battle'&&['play','potion','end'].includes(action.type)
 const before=animate?(typeof structuredClone==='function'?structuredClone(s):JSON.parse(JSON.stringify(s))):null
 const prev={act:s.act,bosses:s.stats.bosses,phase:old,foe:s.battle?.enemies.find(e=>e.hp>0)?.id}
 const wasDefended=protection?.defended
 const legendary=old!=='battle'&&s.deck.filter(c=>CARDS[c.id].rarity==='legendary').length
 const fx=act(s,action)
 if(prev.act!==s.act)enteringBiome=s.act<=3||s.mode==='endless'
 if(s.phase==='result')recordScore=score(s)>(s.mode==='endless'?account.profile.bestEndless||0:account.profile.best)
 if(action.type==='play')sound('cardPlay',{combo:before.battle.plays+1})
 if(['potion','buy','freeze','reroll','rest'].includes(action.type))sound(action.type)
 if(old!=='battle'&&s.deck.filter(c=>CARDS[c.id].rarity==='legendary').length>legendary)sound('legendary')
 endGuard.applied(action.type,s.phase==='battle'?s.battle:null)
 protection=null
 if(animate&&action.type==='play'&&CARDS[before.battle.hand[action.index].id].type!=='attack')buzz('light')
 if(!animate){
  if(fx.some(e=>e.type==='revive')||s.relics.some(id=>!inventory.relics.includes(id)))buzz('success')
  else if(action.type==='buy'||action.type==='take'||action.type==='discardPotion'&&s.reward?.potion)buzz('light')
 }
 track(tale,s,old==='gift'&&action.type==='gift'?null:prev,action)
 if(s.hero==='pack')tale.spirits=[...new Set([...(tale.spirits||[]),...fx.filter(f=>f.type==='summon').map(f=>f.id)])]
 tale.potions=[...new Set([...(tale.potions||[]),...s.potions])]
 if(old==='shop'){
  if(action.type==='buy'){shopPose='positive-finish';phrase=s.shop.items[action.index].id==='potionBag'?'В сумке сюрприз! '+POTIONS[s.potions.at(-1)].name+' уже на поясе.':s.shop.items.filter(g=>g.sold).length>1?'Подкрутка от Боба!':'Честный ролл, без скама!'}
  if(action.type==='buy'&&s.shop.items[action.index].gold)phrase='Первая покупка — сразу золотая! Газуем!'
  if(action.type==='reroll'){
   shopPose=s.frozenShopItem?'follow':'victory-wheel'
   phrase=s.frozenShopItem?'Лёд держится! Остальное поменяла.':
    s.shop.rerolls===1?(rule(s,'freeRoll')?'Боб угощает! Первый ролл за его счёт.':'Свежий завоз! Смотри, что принесли.'):
    s.shop.rerolls%2?'Ещё круг! Сейчас соберём комбо.':'Боб моргнул. Я успела сменить витрину!'
   buzz('light')
   if($('.shop').scrollTop>80)toast(phrase)
  }
  if(action.type==='freeze'){
   const held=!!s.frozenShopItem
   shopPose=held?'follow':'shop'
   phrase=held?'Придержу под стойкой до следующего визита!':'Разморозила, выбирай дальше!'
   buzz('light')
  }
  if(action.type==='remove'){shopPose='follow';phrase='Минус балласт. Газуем в Топ-1!'}
 }else if(s.phase==='shop'){[shopPose,phrase]=merchant(tale,s)}
 if(action.type==='shard'){shopPose='victory-wheel';phrase='Кажется, я слышу щелчок замка!'}
 if(fx.some(v=>v.type==='shard'))toast(s.shards.length===3?'Ключ Таверны собран!':'Печать Таверны · '+s.shards.length+'/3')
 clearSelection();closeAll();save(s)
 if(forging){
  // Прогресс уже записан, даже если WebView закроют во время удара.
  busy=true
  root.inert=true
  try{
   await workbench(card(forging,'full'),card(s.deck[action.index],'full'),sound,buzz)
  }finally{
   busy=false
   root.inert=false
   render()
  }
 }else if(animate){
  busy=true
  root.inert=true
  clearForecast()
  for(const el of document.querySelectorAll('.foe.aim,.handcard.chosen'))el.classList.remove('aim','chosen')
  try{
   if(action.type==='play'&&before.battle.hand[action.index]?.id==='goldDen')$('.spirit-row')?.classList.add('den-flash')
   clearCards(before.battle,s.battle,action,fx)
   await animateCombat({before,after:s,action,fx,buzz,sound})
  }finally{
   busy=false
   root.inert=false
   render()
   if(s.phase==='battle'){
    if(action.type==='end')endGuard.returned(s.battle)
    deal(s,before.battle,action)
    if(!wasDefended&&protection?.defended&&action.type!=='end'&&motion()&&!account.profile.powerSaving)
     $('.self .lifebar')?.classList.add('cover-pulse')
   }else if(motion())afterTravel(inventory,s,action)
  }
 }else{
   render()
   if(motion())afterTravel(inventory,s,action)
 }
 if(s.phase==='battle'&&(old!=='battle'||action.type==='end')){
   sound('draw')
   if(old==='battle'&&action.type==='end')buzz('light')
 }
 if(!animate&&fx.length)burst(fx,buzz,action.type)
}
function inspect(c,action='',live=false,owner=null){
 const v=cardInfo(c,live?s:undefined,live?enemyFocus:null,spiritFocus)
 const glossary=cardChips(c,owner||(!home&&s?.phase==='battle'?s.hero:null))
 const better=cardInfo({...c,gold:true},live?s:undefined,live?enemyFocus:null,spiritFocus)
 const base=live&&cardInfo(c)
 const comparison=base&&(v.desc!==base.desc||v.cost!==base.cost)?
  '<div class="base-compare"><b>Базовый эффект · '+base.cost+' эн.</b><div>'+esc(base.desc)+'</div></div>':''
 const branch=buildName(CARDS[c.id].build)
 layer(v.name,`${branch?banner(branch):''}${card(c,'full',live)}${action}${glossary}${comparison}${!v.gold?`<div class="upgrade"><b>★ Золотая версия · ${better.cost} эн.</b><div>${cardText(better)}</div></div>`:''}`,'cardinfo')
}
const pileNames={draw:'Стопка добора',powers:'Активные таланты',discard:'Сброс',exhaust:'Сожжено',deck:'Колода',hand:'Рука'}
function smith(index){
 const c=s.deck[index],base=cardInfo(c),gold=cardInfo({...c,gold:true})
 const cost=base.cost===gold.cost?gold.cost+' эн.':base.cost+' → '+gold.cost+' эн.'
 const tags=new Set([...cardTerms(c,s.hero),...cardTerms({...c,gold:true},s.hero)])
 layer('Ковка карты',card(c,'full')+
  '<div class="smith-change"><div><b>★ После ковки</b><span>'+I('energy')+cost+'</span></div>'+
  '<p>'+cardText(gold)+'</p></div>'+
  btn('improve:'+index,'Выковать ★','goldBtn')+tagSection([...tags]),'cardinfo smith-preview')
}
const deckLabels={attack:'Атаки',skill:'Навыки',power:'Таланты',junk:'Помехи'}
function viewDeck(filter='all',order='deck'){
 const {counts,rows}=deckView(s.deck,filter,order)
 const toggle=(cmd,text,on,kind='')=>btn(cmd,text,on?'active':'','aria-pressed="'+on+'"'+(kind?' data-kind="'+kind+'"':''))
 const byType=(id,text,kind)=>toggle('deckView:'+id+':'+order,text,filter===id,kind)
 const byCost=(id,text)=>toggle('deckView:'+filter+':'+id,text,order===id)
 const bar='<div class="deck-tools">'+
  '<div class="deck-sort">'+byType('all','Все ('+counts.all+')')+byCost('deck','По порядку')+byCost('cost','По цене'+I('energy'))+'</div>'+
  '<div class="deck-kinds">'+Object.entries(deckLabels).map(([id,label])=>{
    if(id==='junk'&&!counts.junk)return ''
    const kind=id==='junk'?'curse':id
    return byType(id,cardTypeArt(kind)+'<span>'+label+' ('+counts[id]+')</span>',kind)
  }).join('')+'</div></div>'
 const items=rows.map(({c,i})=>listing(c,'look:deck:'+i)).join('')
 layer(pileNames.deck+' · '+counts.all,deckBuild(buildSummary(s))+bar+
  (items||'<p class="empty-filter">В колоде пока нет карт этого типа.</p>'),'deck-sheet')
}
function stack(name='deck',op='look'){
 if(name==='deck'&&op==='look')return viewDeck()
 const list=name==='deck'?s.deck:s.battle[name]
 const options=list.map((c,i)=>({c,i})).filter(({c})=>op==='forget'?removable(c):op!=='smith'||!c.gold)
 if(name==='draw')options.sort((a,b)=>a.c.id.localeCompare(b.c.id))
 layer((op==='smith'?'Выковать ★':op==='forget'?'Убрать карту':pileNames[name])+' · '+options.length,
  (name==='draw'?'<p>Карты показаны без учёта порядка добора.</p>':'')+(options.map(({c,i})=>listing(c,op+':'+name+':'+i,op==='smith'?'★ '+cardInfo({...c,gold:true}).desc:'','',name==='hand')).join('')||'<p>Здесь пока пусто.</p>'))
}
function pause(){
 layer('Меню похода',`<div class="resumeLine">${line(heroArt(s.hero),HEROES[s.hero].name,`Акт ${s.act} · ${biomeFor(s).name}<br>Этаж ${s.totalFloor} · ${score(s)} очков`)}</div>
 ${btn('back','Вернуться в игру','goldBtn')}${vibrationSwitch()}${s.ascension?btn('inRunLevels',I('fire')+'Возвышение '+rank[s.ascension],'quiet wide'):''}${s.rules?.length?btn('rules',I('daily')+'Правила дня','quiet wide'):''}${btn('help','Как играть','purpleBtn')}${btn('relics',I('collection')+relicTitle(),'quiet wide pause-relics')}${btn('codex','Кодекс Таверны','quiet wide')}${feedbackButton()}${btn('home','Сохранить и выйти в Таверну','quiet wide')}${btn('giveup','Завершить забег','quiet health wide')}<small id="sync">${dirty()}</small>`,'pause-menu')
}
const guideLabels={keeper:'Золотые Триплеты',chrono:'Цепной разряд',alchemist:'Кровавые самоцветы',mech:'Дроны и Магнетизм',pack:'Стая духов',pirate:'Дублоны и бортовые пушки',dragon:'Облики и Дыхание Дракона',murloc:'Прилив и усиление руки'}
function tideGauge(b){
 return 'Прилив '+b.tide+'/3'+(b.wave?' · Волна '+b.wave:'')
}
function tideBook(b){
 return '<div class="glass tide-gauge"><b>'+tideGauge(b)+'</b><p>Приливов за бой — '+b.tides+'. Разыграно временных карт — '+b.catches+'.</p>'+
  chips(['tide','handBuff','shoal','adaptation','fishing','wave','moor'])+'</div>'
}
function drakeGauge(b){
 return (b.form==='scale'?'Чешуя':'Пламя')+' · Дыхание '+b.breathMeter+'/3 · Жар '+b.shifts%3+'/3'
}
function drakeBook(b){
 return '<div class="glass dragon-gauge"><b>'+drakeGauge(b)+'</b><p>Кличей за бой — '+b.cries+'. До Дыхания осталось '+(3-b.breathMeter)+' из 3. До щита за смену Облика — '+(3-b.shifts%3)+' из 3.</p>'+textChips('Облики · Жар Гнезда · Боевой клич · Дыхание Дракона · Ожог · Выдержка')+'</div>'
}
function guideBody(id){
 const guide=heroGuides[id]
 const active=currentPage()==='battle'&&s.hero===id
 const live=active?(s.battle.drones||[]).map(droneLine).join('')+packBook(s.battle)+(id==='pirate'?fleetBook(s.battle):id==='dragon'?drakeBook(s.battle):id==='murloc'?tideBook(s.battle):''):''
 const entries=[['shield','Как защищаться',guide.defense],['star','Главный ресурс',guide.resource],['sword','Совет на бой',guide.tip]]
 return `<div class="manual-banner glass">${heroArt(id)}<div class="grow"><small>Памятка героя</small><h3>${HEROES[id].name}</h3><span>${guideLabels[id]}</span></div></div>
 ${active?btn('showHeroSteps',I('help')+'Показать подсказки на поле','purpleBtn guide-repeat'):''}
 <div class="manual-lessons">${entries.map(([key,title,copy])=>`<section class="manual-rule"><h3>${I(key)}${title}</h3><p>${esc(copy)}</p></section>`).join('')}</div>
 ${live?banner('Сейчас в бою')+live:''}
 ${banner('Пять веток сборки')}
 <div class="manual-branches">${heroBuilds[id].map(key=>btn('build:'+key,
  '<span class="branch-art">'+cardArt(byBuild[key][0].id)+'</span><span class="grow"><b>'+buildName(key)+'</b><small>'+esc(plans[key])+'</small></span>'+I('right'),'guide-branch wide')).join('')}</div>`
}
function heroManual(id){
 if(heroes.includes(id))layer('Как играть за героя',guideBody(id),'hero-manual')
}
function guidePicker(){
 const id=home?hero:s.hero
 return banner('Ваш герой')+`<div class="help-guides">
  ${btn('helpHero:'+id,heroArt(id)+'<div class="grow"><b>'+HEROES[id].name+'</b><small>Как защищаться, ресурс и сборки</small></div>'+I('right'),'my-guide glass wide')}
  <small>Откройте памятку любого героя</small>
  <div class="guide-list">${heroes.map(key=>btn('helpHero:'+key,heroArt(key),'portrait'+(key===id?' active':''),'aria-label="'+HEROES[key].name+'"')).join('')}</div></div>`
}
function help(){
 layer('Как играть',`${btn('learn','🎓 Обучение','quiet wide')}<div class="reaction">${mascot('follow')}<div><h3>Газуем в Топ-1!</h3><p>Пройдите три акта по 15 этажей. Отправная точка внизу карты.</p></div></div>
 ${guidePicker()}
 <p>Откройте «Словарь», чтобы увидеть действующие эффекты и намерения. Мигание на полоске здоровья показывает ожидаемый урон. Тап во время анимации ускорит её.</p>
 <p>Чтобы сыграть карту, выберите её и нажмите на цель или кнопку «Сыграть». Можно перетащить карту прямо на врага.</p>
 ${banner('Как работают карты и теги')}
 <div class="type-key">${Object.keys(types).map(type=>typeMark(type)).join('')}</div>
 <p>Значок справа от цены показывает тип карты. Рамка и камень под рисунком показывают редкость. Если карта посерела, её пока нельзя сыграть. Красная цена означает, что не хватает энергии.</p>
 <p>Золотая искра у цены подсказывает, что сейчас сработает комбо. Если для него нужна определённая цель, проверьте свечение при наведении на врага.</p>
 <p>Снежинка в Лавке бесплатно откладывает один товар до следующего визита. Нажмите снова, чтобы снять заморозку, или выберите другой товар. В следующей Лавке отложенный товар можно заморозить заново.</p>
 <p>Для осмотра выберите карту в руке и нажмите на лупу «Осмотр» или удерживайте карту пальцем. В Лавке и Колоде нажмите на саму карту. В Награде лупа справа открывает свойства, а нажатие на строку сразу забирает карту. Метка «✦ В ваш билд» отмечает карты, которые подходят вашей сборке.</p>
 <p>Под большой картой нажмите на любой тег. Появятся описание свойства и пример расчёта. Например, если у вас 8 Блока, удар на 11 отнимет только 3 здоровья.</p>
 <p>Числа на картах в руке уже учитывают вашу Силу и Слабость, а при выборе цели — её Уязвимость. <b class="live-num up">Зелёным</b> показано усиление, <b class="live-num down">оранжевым</b> — ослабление. Зелёный кристалл означает скидку. Прогноз на полоске здоровья учитывает Блок и щиты.</p>
 <p>Бирюзовая рамка и галочка у здоровья означают, что защиты хватит на все удары, если закончить ход сейчас. Потери ХП мимо Блока показаны отдельно. Нажмите на галочку или предупреждение, чтобы узнать подробности.</p>
 ${banner('Эффекты и карты-помехи')}
 <div class="effect-guide">${[
  ['weak','Слабость','Атаки наносят на 25% меньше урона.'],
  ['vuln','Уязвимость','Атаки по цели наносят в 1,5 раза больше урона.'],
  ['poison','Яд','Отнимает ХП в начале хода сквозь Блок.'],
  ['bleed','Кровотечение','Отнимает ХП в конце хода сквозь Блок.'],
  ['curse','Проклятия и статусы','Занимают место в руке. Обычный «Скам» в конце хода отнимет 3 ХП, «Долг трактиру» — 2 ХП. Разыграйте их или сожгите.']
 ].map(([id,name,desc])=>`<div>${I(terms[id]?.icon||id)}<span><b>${name}</b> · ${desc}</span></div>`).join('')}</div>
 <p>Нажмите на значок под полоской ХП героя или врага, чтобы узнать, как действует эффект и сколько он продлится.</p>
 <p>На ход даётся 3 энергии и 5 карт. В конце хода карты из руки уходят в сброс, а карты с Выдержкой остаются. Когда колода опустеет, сброс вернётся в добор. Блок гасит урон до начала вашего следующего хода.</p>
 <p>Зелья в бою не требуют энергии. Если пояс полон, осмотрите флаконы в награде и нажмите «Заменить» под ненужным. Сделайте это до выбора карты. Нажмите на реликвию, чтобы узнать её эффект. На привале выбирайте между лечением и улучшением карты.</p>
 ${banner('Редкость наград')}
 <p>С каждым актом в обычных боях чаще выпадают редкие и эпические карты. За элиту вы получите хотя бы одну эпическую или легендарную карту на выбор. Боссы I и II актов предлагают три разные легендарные карты, а с «Шулерским кубиком» — четыре. Возьмите одну из них. Знак ✦ отмечает карты вашей сборки.</p>
 <p>Последняя карта в Лавке эпическая в 88% случаев и легендарная в 12%. Звезда ★ означает улучшение карты любой редкости.</p>
 <p>После седьмого этажа первого и второго актов выберите один аксессуар из четырёх. На экране героя откройте «Возвышение», чтобы увидеть условия всех ступеней.</p>
 <p>Играя Стаей, коснитесь духа для подробностей. Для выбора цели нажмите карту, затем духа и «Сыграть». Можно перетащить карту прямо на духа. Меч у героя показывает общий удар Стаи в конце хода до защиты врагов.</p>
 ${banner('Герои')}${heroes.map(id=>line(heroArt(id),HEROES[id].name,HEROES[id].desc)).join('')}
 ${banner('Словарь')}${Object.values(STATUS).map(v=>line(icon(v.icon||v.id),v.name,v.desc)).join('')}`)
}
// В WebView клавиатура может уменьшить только видимую часть окна, не меняя 100dvh.
function fitGuestBook(){
 if(!popup.classList.contains('book-open'))return
 const viewport=window.visualViewport,box=stage.getBoundingClientRect()
 const top=Math.max(0,(viewport?.offsetTop||0)-box.top)
 const height=Math.min(box.height-top,viewport?.height||innerHeight)
 popup.style.setProperty('--book-top',top+'px')
 popup.style.setProperty('--book-height',height+'px')
 popup.classList.toggle('book-compact',height<500)
}
window.visualViewport?.addEventListener('resize',fitGuestBook)
window.visualViewport?.addEventListener('scroll',fitGuestBook)
function guestBook(onEnter){
 const initial=needsName()
 layer(initial?'Книга гостей Таверны':'Имя героя',`
  <div class="book-welcome">${mascot('follow')}
   <div><b>Леди HSRegina</b><p>${initial?'У огня как раз есть место! Как записать тебя в книгу гостей?':'Хочешь сменить имя? Я уже приготовила перо!'}</p></div>
  </div>
  <form class="book-form" autocomplete="off" novalidate>
   <div class="book-label"><label for="hero-name">Имя героя</label>
    <button type="button" class="book-dice" aria-label="Случайное имя">🎲 Случайное</button></div>
   <input id="hero-name" type="text" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"
    value="${initial?'':esc(heroDisplayName())}" placeholder="Например, Янтарный Лис" aria-describedby="name-hint name-error" required>
   <small id="name-hint">2–24 символа. Русские и латинские буквы, цифры, пробел, дефис и подчёркивание.</small>
   <small id="name-error" role="alert"></small>
   <button class="goldBtn" type="submit">${initial?'Войти в Таверну':'Сохранить имя'}${I('right')}</button>
  </form>
  <div class="book-privacy">${I('lock')}<small>В рейтинге и на карточках походов видно только имя героя. Ваш ник Telegram скрыт.</small></div>`,'guestbook')
 const input=by('hero-name'),error=by('name-error'),form=input.form
 const check=()=>{
  const name=normalizeHeroName(input.value)
  input.setAttribute('aria-invalid',String(!name))
  error.textContent=name?'':!input.value.trim()?'Введите имя или бросьте кубик.':/https?|t\.me/i.test(input.value)?'Ссылки в имени запрещены.':'Проверьте длину и символы в имени.'
  return name
 }
 input.addEventListener('input',check)
 form.querySelector('.book-dice').addEventListener('click',()=>{
  input.value=randomHeroName()
  check()
  sound('click')
 })
 form.addEventListener('submit',e=>{
  e.preventDefault()
  const name=check()
  if(!name||!setHeroName(name)){input.focus();return}
  sound('click')
  if(initial){closeAll();onEnter()}
  else{layers.splice(-2);profile()}
 })
 fitGuestBook()
 form.closest('.sheet').tabIndex=-1
 form.closest('.sheet').focus({preventScroll:true})
}
function profile(){
 const p=account.profile
 layer('Профиль',`${logo}
 ${btn('editName','<span class="grow"><small>Имя героя'+(account.guest?' · Гостевой режим':'')+'</small><b>'+esc(heroDisplayName())+'</b></span><span>Изменить</span>'+I('right'),'profile-name glass wide')}
 ${account.guest?'':'<small id="sync">'+dirty()+'</small>'}
 <div class="metrics"><div><b>${p.runs}</b>Забеги</div><div><b>${p.best}</b>Рекорд</div><div><b>${p.wins}</b>Победы</div></div>
 <div class="profile-streak">${I('fire')}<span>Серия побед <b>${p.streak}</b></span><span>Лучшая серия <b>${p.bestStreak}</b></span></div>
 ${btn('journal',I('book')+'Журнал походов'+I('right'),'journal-open wide')}
 <p>Собрано карт ${p.cards.length} из ${Object.keys(CARDS).length}</p>${banner('Возвышение')}<div class="level-heroes">${heroes.map(id=>'<div>'+heroArt(id)+'<b>'+rank[p.heroAscension[id]]+' / XV</b></div>').join('')}</div>
 <div class="wear">${backArt(look(p,'back'))}<div><small>Титул</small><b>${styles[look(p,'title')][1]}</b></div></div>${btn('wardrobe','Рубашки и титулы','purpleBtn')}
 ${banner('Достижения')}${Object.entries(p.badges).map(([k,name])=>line(icon(p.achievements.includes(k)?'medal':'lock'),name,p.challenges[k],p.achievements.includes(k)?'earned':'dim')).join('')}`)
}
const byBuild=Object.fromEntries(Object.keys(builds).map(id=>[id,Object.values(CARDS).filter(c=>c.build===id)]))
const branches=h=>Object.keys(builds).filter(id=>byBuild[id][0].hero===h)
function buildIndex(){
 const count=tale.cards
 return '<div class="build-index">'+heroes.map(h=>'<h3>'+heroArt(h)+HEROES[h].name+'</h3>'+branches(h).map(id=>{
   const cards=byBuild[id]
   const known=cards.filter(c=>count.includes(c.id)).length
   return btn('build:'+id,line(cardArt(cards.at(-1).id),buildName(id),plans[id])+ '<small>'+known+'/'+cards.length+'</small>','service wide build-link')
 }).join('')).join('')+'</div>'
}
function buildPicker(){
 return '<label class="build-picker">'+I('cards')+'<select id="branch" aria-label="Фильтр по сборке"><option value="">Все сборки · '+Object.keys(builds).length+'</option>'+
 heroes.map(h=>'<optgroup label="'+HEROES[h].name+'">'+branches(h).map(id=>'<option value="'+id+'" '+(branchFilter===id?'selected':'')+'>'+buildName(id)+'</option>').join('')+'</optgroup>').join('')+
 '</select>'+I('down')+'</label>'+(branchFilter?'<p>'+plans[branchFilter]+'</p>':'')
}
popup.addEventListener('change',e=>{
 if(e.target.id!=='branch')return
 branchFilter=e.target.value
 filter=branchFilter?byBuild[branchFilter][0].hero:'any'
 layers.pop();collection()
})
function buildChoice(options,target){
 const {id,items,kind}=options
 let prompt=kind==='mixture'?'Выберите микстуру. Она сработает сразу и не займёт место на поясе.':
  kind==='house'?'Выберите одну временную карту за 0 энергии на этот ход.':
  id==='signetMark'?'На какую карту поставить метки Триплета?':'Какую карту сжечь ради энергии и молнии?'
 const fishing=CARDS[id].ops.some(([op])=>op==='fishing')?items.map((_,i)=>fishingForecast(s,selected,target,i)):null
 if(fishing){
  const result=fishing[0]
  if(!result)prompt='После розыгрыша бой завершится. Временная карта в колоду не попадёт.'
  else if(!result.hand.length)prompt='Рука заполнится до Рыбалки. Выбранная карта уйдёт в сброс. Скидка действует только в этом ходу.'
  else if(result.discard.length||result.hand.length>1)prompt+=' В руку — '+result.hand.length+', в сброс — '+result.discard.length+'.'
 }
 const rows=items.map((c,i)=>{
   const cmd='chooseCard:'+i+':'+(target??'')
   if(kind==='mixture')return btn(cmd,line(icon(c.icon),c.desc,'Применить сейчас')+I('right'),'service wide mixture')
   const tags=kind==='house'?rarity[CARDS[c.id].rarity]:id==='signetMark'?'Метки · '+(s.battle.triplets[c.id]||0)+'/3':'Сжигание'
   const result=fishing?.[i],v=result?.info||cardInfo(c,fishing?undefined:s)
   const other=result?.hand.find(d=>d.handBuff!==result.card.handBuff)
   const detail=esc(tags)+'<br>'+cardText(v)+(other?'<br>У остальных находок +'+other.handBuff+'.':'')
   return listing(result?.card||c,cmd,detail,I('right'),true,'','',v)
 }).join('')
 layer(CARDS[id].name,'<p>'+prompt+'</p>'+rows+btn('back','Отмена','quiet wide'),'build-choice')
}

function collection(){
 const p=account.profile
 const list=Object.values(CARDS).filter(c=>branchFilter?c.build===branchFilter:filter==='any'||filter===c.hero)
 layer('Коллекция · '+Object.keys(CARDS).length,`${schoolTabs(filter,'filter')}
 ${buildPicker()}<p>Галочкой отмечены карты из колод завершённых походов. Для легендарных карт под замком нужна победа соответствующим героем.</p>
 ${list.map(c=>listing(c,'info:'+c.id,'',c.unlock&&!p.unlocks.includes(c.unlock)?I('lock'):p.cards.includes(c.id)?I('check'):'')).join('')}`)
}
const recordRank=t=>Number.isInteger(t.ascension)&&rank[t.ascension]||'0'
function recordTitle(t){
 const style=readLoadout(t.loadout,t.hero)?.title
 return style?'<small class="record-title">'+styles[style][1]+'</small>':''
}
const journalDate=t=>esc(String(t.date||'').split('-').reverse().join('.'))+' · '+(t.mode==='endless'?'Бесконечный Шпиль · акт '+esc(t.act):t.mode==='daily'?'Забег дня':'Поход')
function journal(){
 const items=journalEntries(account.history)
 const rows=items.map((t,i)=>{
  const badge=t.mode==='endless'?journalOutcome(t):t.win?I(t.crown?'crown':'trophy')+(t.crown?'Истинный финал':'Победа'):'Этаж '+t.floor
  return btn('loadout:'+i,heroArt(t.hero)+`<div class="grow">
   <small>${journalDate(t)}${t.act?' · '+biomeFor(t).name:''}</small><b>${HEROES[t.hero].name}</b>
   <span class="journal-meta">${badge}${t.mode==='endless'?'':t.ascension?' · '+recordRank(t):''}</span></div>
   <div class="journal-score">${t.score}<small>${form(t.score,'очко','очка','очков')}</small>
   ${t.streak>=2?'<span class="journal-flame" aria-label="Серия побед '+t.streak+'">'+I('fire')+t.streak+'</span>':''}</div>${I('right')}`,'journal-row wide'+(t.win?' won':''))
 }).join('')
 layer('Журнал походов','<b class="journal-name">'+esc(heroDisplayName())+'</b>'+(items.length?'<small>Последние 15 походов. Выберите запись, чтобы посмотреть сборку или скачать PNG.</small>'+rows:
   '<div class="empty-journal">'+I('book')+'<h3>Первая страница пока пуста</h3><p>Здесь появятся итоги вашего первого похода и его сборка.</p></div>'),'journal')
 Object.assign(layers.at(-1),{items,journal:true,local:true})
}
const endlessOutcome=t=>t.exitedSafely?journalOutcome(t):'Пал на этаже '+esc(t.floor)
function recordRow(t,i,local){
 const flags=(t.crown?'<span class="crown">'+I('crown')+'</span> ':'')+(t.peak?'<span class="peak">🔥 XV</span> ':'')
 const caption=t.mode==='endless'?esc(HEROES[t.hero].name)+'<br>Акт '+esc(t.act)+' · Этаж '+t.floor+'<br>'+endlessOutcome(t):
  (t.win?'Победа':'Этаж '+t.floor)+(t.ascension?' · '+recordRank(t):'')
 return btn('loadout:'+i,'<b>'+(i+1)+'</b>'+heroArt(t.hero)+'<div class="grow">'+flags+esc(recordName(t,local,account.profile.name))+recordTitle(t)+'<small>'+caption+'</small></div><b class="yellow">'+t.score+'</b>'+I('right'),'ranking wide'+(t.me?' me':''))
}
function showLoadout(i){
 const source=layers.at(-1),t=source?.items?.[i]
 if(!t)return
 const data=readLoadout(t.loadout,t.hero)
 const title=t.crown?'<span class="crown" aria-label="Истинный финал">'+I('crown')+'</span> ':''
 const archive=source.journal
 const lead=archive?journalDate(t)+(t.act?' · '+biomeFor(t).name:''):'Место '+(i+1)+' · '+(t.mode==='endless'?endlessOutcome(t):t.win?'Победа':'Этаж '+t.floor)
 const stats=`<div class="record-summary glass">${heroArt(t.hero)}
  <div class="grow"><small>${lead}</small>
  <h3>${title}${esc(recordName(t,source.local,account.profile.name))}</h3>${recordTitle(t)}<span>${HEROES[t.hero].name}</span></div></div>
  <div class="record-stats"><div><b>${t.score}</b>Очки</div><div><b>${t.floor}</b>Этаж</div><div>${t.mode==='endless'?'<b>'+esc(t.act)+'</b>Акт':'<b>'+recordRank(t)+'</b>Возвышение'}</div></div>`
 let details='<p class="missing-loadout">Состав колоды для этого рекорда не был сохранён.</p>'
 if(data){
  const cards=data.cards.map((c,index)=>listing(c,'recordCard:'+index,'',I('search'))).join('')
  const relics=data.relics.map(id=>btn('relic:'+id,relicArt(id),'round','aria-label="'+esc(RELICS[id].name)+'" title="'+esc(RELICS[id].name)+'"')).join('')
  details='<div class="record-build">'+I('cards')+'<div class="grow"><b>'+(buildName(data.build)||'Смешанная сборка')+'</b><small>Карт в колоде · '+data.deckSize+'</small></div></div>'+
   (cards?banner('Лучшие карты')+cards:'')+(relics?banner('Реликвии · '+data.relics.length)+'<div class="record-relics">'+relics+'</div>':'')
 }
 const outcome=archive?`<div class="journal-outcome ${t.win?'won':''}">${I(t.win?'trophy':t.foe==='surrender'?'book':'skull')}
  <div class="grow">${journalOutcome(t)}${t.streak>=2?'<small>Серия побед · '+t.streak+'</small>':''}</div></div>
  ${btn('journalPNG',I('download')+'Скачать PNG','purpleBtn journal-png')}`:''
 layer(archive?'Итоги похода':'Сборка игрока',stats+outcome+details,'record-info')
 Object.assign(layers.at(-1),{deck:data?.cards,hero:t.hero,entry:archive?t:null})
}
async function leaderboard(){
 const v=period
 layer('Рейтинг',`${logo}<div class="tabs ranking-tabs">${[['day','Топ дня'],['week','Неделя'],['all','Зал славы'],['endless','∞ Бесконечный']].map(([id,t])=>btn('period:'+id,t,id===v?'active':'','aria-pressed="'+(id===v)+'"')).join('')}</div>
 ${board.ready?btn('scope',personal?'Рейтинг канала':'Мои результаты','quiet'):''}<div id="ranking">Загрузка…</div>`)
 const target=by('ranking'),sheet=layers.at(-1)
 try{
  const {items,date,local}=await top(v,personal)
  if(!target.isConnected)return
  sheet.items=items
  sheet.local=local
  const heading=v==='endless'?'Бесконечный Шпиль':v==='day'?'Забег дня · '+esc(date):v==='week'?'Лучшие результаты с понедельника':'Рекорды всех сезонов'
  target.innerHTML='<p>'+heading+(local?' · Личные результаты':' · HSRegina')+'</p>'+
   (items.length?'<small class="record-hint">Нажмите на игрока, чтобы увидеть сборку</small>'+items.map((t,i)=>recordRow(t,i,local)).join(''):`<div class="reaction">${mascot('sit-grounded')}<p>Здесь пока тихо. Завершите ${v==='endless'?'поход в Бесконечном Шпиле':v==='day'?'забег дня':'поход'}, чтобы открыть счёт!</p></div>`)
 }catch{target.innerHTML=btn('period:'+v,'Обновить рейтинг','purpleBtn')}
 // При возврате из карточки игрока восстанавливаем результаты, вкладку и позицию.
 if(target.isConnected)sheet.body=target.parentElement.innerHTML
}

async function begin(mode){
 if(busy)return
 busy=true
 try{
  const ticket=await start({mode,hero,ascension:mode==='daily'?0:ascension})
  if(!account.profile.runs&&!account.profile.tutorial)account.profile.tutorial={seen:[],skipped:false}
  s=createRun({...ticket,unlocks:account.profile.unlocks});s.startedAt=ticket.startedAt;hero=s.hero
  enteringBiome=true
  if(s.phase!=='gift')track(tale,s,null)
  tale.potions=[...new Set([...(tale.potions||[]),...s.potions])]
  clearSelection();closeAll();home=false;save(s);render()
 }finally{busy=false}
}
function selectCard(i){
 if(!s.battle.hand[i])return
 if(i===selected&&canPlay(s,i)&&!cardInfo(s.battle.hand[i],s).target){cast();return}
 sound('cardTap')
 selected=i;pot=-1;spiritFocus=0;buzz();updateSelection()
}
function cast(target,choice){
 if(selected>=0&&needsSpirit(CARDS[s.battle.hand[selected].id])&&!s.battle.pack?.length)return toast('Сначала призовите духа')
 if(selected<0&&pot<0)return
 if(selected>=0&&['signetMark','fuelBolt'].includes(s.battle.hand[selected].id)&&!cardOptions(s,selected).items.length)return toast('В руке нет подходящей карты')
 if(selected>=0&&!canPlay(s,selected))return toast(handState(s,selected).reason)
 const v=pot>=0?POTIONS[s.potions[pot]]:cardInfo(s.battle.hand[selected],s)
 if(target!=null&&v.spirit&&!v.target)return toast('Выберите духа и нажмите «Сыграть»')
 if(v.target&&target!=null&&!canTarget(s,target)){updateSelection();return toast('Провокация! Сначала одолейте защитника')}
 if(v.target&&target==null){
  const enemies=targetIndices(s)
  if(enemies.length>1){updateSelection();return toast('Укажите врага')}
  target=enemies[0]
 }
 const options=selected>=0&&choice===undefined?cardOptions(s,selected):null
 if(options?.items.length)return buildChoice(options,target)
 return runAction({type:pot>=0?'potion':'play',index:pot>=0?pot:selected,target,spirit:spiritFocus,choice})
}
function dial(){
 const max=account.profile.heroAscension[hero]
 const text=max?'Возвышение '+rank[ascension]:'Возвышение'
 const note=ascension===15&&account.profile.heroPeak[hero]?'Открыт ∞':'Очки +'+ascension*10+'%'
 const label=endlessSelected()?'<b>∞ Бесконечный Шпиль</b><small>Правила</small>':
  I('fire')+`<b>${text}</b><small>${max?note+' · Правила':I('lock')+'Откроется после первой победы'}</small>`
 return `<div class="ladder ${max?'':'locked'}">
 ${max?ib('shift:-1','left','Уменьшить Возвышение'):''}
 ${btn('levels',label,'ladder-label')}
 ${max?ib('shift:1','right','Увеличить Возвышение'):''}</div>`
}
function difficulty(n,endless=false){
 return `<div class="level-notes">${trials.map((desc,i)=>`<div class="${i===n?'current':i<=n?'on':'off'}"><b>${rank[i]}</b><span>${endless&&i===5?'На первом перевале вернётся 45% недостающего здоровья. Дальше на 5 п. п. меньше за акт, до 15%.':desc}</span></div>`).join('')}</div>`
}
const endlessIntro='<p>После каждого акта можно забрать трофей и получить +25% очков. При поражении очки сохранятся без бонуса. С IV акта защита от слишком сильного удара действует только в первый ход. Начиная с VI акта каждый третий рубеж охраняет Грань Архонта.</p>'
function showLevels(){
 const max=account.profile.heroAscension[hero],peak=account.profile.heroPeak[hero],endless=endlessSelected()
 layer(endless?'Бесконечный Шпиль':'Возвышение · '+rank[ascension],`<div class="rank-sticky"><div class="level-picker">${rank.map((r,i)=>btn('level:'+i,r,!endless&&i===ascension?'active':'',i>max?'disabled':'')).join('')}
 ${peak?btn('level:endless','∞ Бесконечный Шпиль','endless-level'+(endless?' active':''),'aria-pressed="'+endless+'"'):''}</div>
 <small>${HEROES[hero].name} · Открыто ${peak?'∞':rank[max]+' / XV'}</small>
 ${btn('back',endless?'Выбрать Бесконечный Шпиль':'Выбрать '+rank[ascension]+' · Очки +'+ascension*10+'%','purpleBtn')}</div>
 ${endless?endlessIntro:max===15&&!peak?'<p>Победите на XV, чтобы открыть Бесконечный Шпиль за этого героя.</p>':'<p>Победа за этого героя открывает следующую ступень. Все выделенные правила действуют вместе.</p>'}
 ${difficulty(ascension,endless)}`,'rank-panel')
}
function secondBoss(){
 const n=s.map[0],id=n.bossId
 return `<div class="scroll view second-duel">${banner('Возвышение XV · Второй бой')}
 <div class="boss-portrait">${enemyArt(id)}</div><h2>${ENEMIES[id].name}</h2><p>Первый страж повержен. Прежде чем забрать Корону, одолейте ещё одного босса в локации «${biomeFor(s).name}». Здоровье и зелья остались с прошлого боя.</p>
 ${btn('node:'+n.id,I('sword')+'Второй поединок','goldBtn')}</div>`
}
async function handle(command,source){
 if(busy||telegramRequired)return
 const [a,k,j]=command.split(':'),i=Number(k)
 if(layers.length)layers.at(-1).top=$('.sheet-body').scrollTop
 switch(a){
 case 'acceptServer':return acceptServer()
 case 'dismissUpdate':
  foundVersion=''
  $('.update-notice')?.remove()
  return
 case 'applyUpdate':
  if(!foundVersion||!updatePages.has(currentPage()))return
  busy=true
  try{
   await saveBeforeUpdate()
   location.replace(updateReloadUrl(location.href,foundVersion))
  }finally{busy=false}
  return
 case 'learn':return teach(currentPage(),true)
 case 'coachSkip':case 'coachNext':return advanceCoach(a==='coachSkip')
 case 'bossPanel':return bossPanel()
 case 'rules':return layer('Правила дня',dailyRules(s.rules))
 case 'wardrobe':return wardrobe()
 case 'equip':{
  if(!['title','back'].includes(k)||!owned(account.profile,j))return
  account.profile[k]=j;persist(true)
  const pos=layers.at(-1).top;layers.splice(-2);profile();wardrobe()
  $('.sheet-body').scrollTop=pos;return
 }
 case 'study':return study(i)
 case 'feedback':return sendFeedback()
 case 'gift':buzz('success');return runAction({type:a,index:i})
 case 'accessory':return runAction({type:a,index:i})
 case 'sound':return soundMenu()
 case 'patchNotes':dismissMix();return showPatchNotes()
 case 'mute':toggleSound();refreshMix();return
 case 'mixclose':return dismissMix()
 case 'haptics':{
  const on=account.profile.haptics=!account.profile.haptics
  if(!on)buzz.stop()
  source.setAttribute('aria-checked',String(on))
  source.querySelector('small').textContent=on?'Вкл':'Выкл'
  if(source.closest('.sheet'))layers.at(-1).body=$('.sheet-body').innerHTML
  persist(true)
  if(on)buzz('light')
  return
 }
 case 'powerSaving':
  account.profile.powerSaving=!account.profile.powerSaving
  setPowerSaving(account.profile.powerSaving)
  persist(true);refreshMix();return
 case 'dictionary':return dictionary()
 case 'explain':return explain(k,source)
 case 'back':return back()
 case 'home':closeAll();home=true;clearSelection();return render()
 case 'resume':home=false;hero=s.hero;render();return
 case 'prev':case 'next':case 'hero':
  hero=a==='hero'?k:heroes[(heroes.indexOf(hero)+(a==='next'?1:heroes.length-1))%heroes.length];buzz();render();return
 case 'new':return layer('Новый забег',`<p>Начав новый забег, вы потеряете текущий прогресс на этаже ${s.totalFloor}. В рейтинг этот поход не попадёт.${account.profile.streak?' Серия побед прервётся.':''}</p>${launch()}${btn('daily','Забег дня','purpleBtn')}`)
 case 'daily':await refreshDay();return layer('Забег дня',`<div class="reaction">${mascot('victory-wheel')}<div><p>Один маршрут для всех. Смена в полночь по Москве.</p></div></div><p>Герой дня — ${HEROES[account.dailyHero].name} · без Возвышения. Все классовые карты открыты. В зачёт идёт лучший результат дня.</p>${dailyRules(rulesFor(account.dailySeed))}${btn('begin:daily','Газуем в Топ-1!','goldBtn')}`)
 case 'normal':case 'endless':return begin(a)
 case 'levels':return showLevels()
 case 'depth':return layer('Бесконечный Шпиль',banner('Акт '+s.act+' · '+biomeFor(s).name)+depthTrials(s.act,endlessRules(s.act))+endlessIntro+btn('back','К походу','goldBtn'))
 case 'climb':case 'exit':return runAction({type:a})
 case 'inRunLevels':return s.mode==='endless'?layer('Бесконечный Шпиль',endlessIntro+difficulty(15,true)):layer('Возвышение '+rank[s.ascension]+' · +'+s.ascension*10+'%',difficulty(s.ascension))
 case 'shift':case 'level':{
  const p=account.profile,max=p.heroAscension[hero],count=max+1+Number(p.heroPeak[hero])
  const current=endlessSelected()?16:ascension
  const n=a==='level'?(k==='endless'?16:i):(current+i+count)%count
  if(!Number.isInteger(n)||n<0||n>=count)return
  endlessHero=n===16?hero:''
  p.selectedAscension[hero]=Math.min(15,n);persist(true);render()
  if(a==='level'){layers.pop();showLevels()}
  return
 }
 case 'begin':return begin(k)
 case 'startBrew':{
  const id=HEROES[hero].potion,v=POTIONS[id]
  return layer(v.name,`<div class="sceneicon">${potionArt(id)}</div>${banner('Стартовое зелье')}<p>${v.desc}</p><small>Один флакон в начале похода. Можно использовать в бою без затрат энергии.</small>${textChips(v.desc)}`,'iteminfo')
 }
 case 'brew':{
  const v=POTIONS[k]
  return layer(v.name,`<div class="sceneicon">${potionArt(k)}</div>${banner(rarity[v.rarity]+' · зелье')}<p>${esc(v.desc)}</p>${textChips(v.desc)}`,'iteminfo')
 }
 case 'starter':return layer('Стартовая колода',HEROES[hero].deck.map(id=>listing({id},'info:'+id)).join(''))
 case 'stats':return profile()
 case 'editName':return guestBook()
 case 'journal':return journal()
 case 'journalPNG':{
  const entry=layers.at(-1)?.entry
  if(!entry||busy)return
  busy=true
  try{await shareResult(entry,'journal',toast,entry.streak,heroDisplayName())}finally{busy=false}
  return
 }
 case 'collection':branchFilter='';filter=hero;return collection()
 case 'build':branchFilter=k;filter=byBuild[k][0].hero;return collection()
 case 'filter':branchFilter='';filter=k;layers.pop();return collection()
 case 'loadout':return showLoadout(i)
 case 'recordCard':{
  const info=layers.at(-1)
  if(info?.deck?.[i])return inspect(info.deck[i],'',false,info.hero)
  return
 }
 case 'scope':personal=!personal;layers.pop();return leaderboard()
 case 'period':period=k;layers.pop();return leaderboard()
 case 'top':period=home?'day':s.mode==='endless'?'endless':s.mode==='normal'?'all':'day';return leaderboard()
 case 'help':return help()
 case 'pause':return pause()
 case 'giveup':return layer('Завершить забег?',`<p>Поход закончится поражением. Результат и найденные карты сохранятся.</p>${btn('surrender','Завершить поход','purpleBtn')}${btn('back','Вернуться','quiet wide')}`)
 case 'challenge':return challengeFriend(s,account.profile.streak)
 case 'download':case 'share':
  busy=true
  try{await shareResult(s,a,toast,account.profile.streak,heroDisplayName())}finally{busy=false}
  return
 case 'deck':return stack()
 case 'deckView':layers.pop();return viewDeck(k,j)
 case 'hand':return stack('hand','pick')
 case 'pile':return stack(k)
 case 'look':return inspect(k==='deck'?s.deck[+j]:s.battle[k][+j],'',k==='hand')
 case 'pick':closeAll();return selectCard(+j)
 case 'info':return inspect({id:k})
 case 'previewCard':return inspect({id:k,gold:j==='1'})
 case 'previewBuild':return byBuild[k]?layer(buildName(k),`<p>${esc(plans[k])}</p>`+byBuild[k].filter(c=>!c.token).map(c=>listing({id:c.id},'info:'+c.id,'',I('search'))).join('')):undefined
 case 'relics':return showRelics()
 case 'relic':{
  const r=RELICS[k],lore=r.lore||relicLore[k]
  return layer(r.name,`<div class="sceneicon">${relicArt(k)}</div>${banner(relicCategory(r))}<p>${r.desc}</p>${lore?'<small>'+esc(lore)+'</small>':''}${textChips(r.desc)}`,'iteminfo')
 }
 case 'status':{
  const foe=source.closest('.foe'),owner=foe?s.battle.enemies[Number(foe.id.slice(3))]:s.battle
  const amount=foe&&k==='timer'?enemyStatuses(owner,planFor(s,owner))[k]:owner.status[k]
  let detail=foe?enemyStatusHint(k,amount,s.battle):''
  if(!foe&&k==='str'&&owner.gemStrength)detail='Сейчас '+amount+' Силы. В конце хода бонус Огранки (+'+owner.gemStrength+') исчезнет, останется '+(amount-owner.gemStrength)+'.'
  if(k==='weak'||k==='vuln')detail='Ещё '+plural(amount,'ход','хода','ходов')+'.'
  if(k==='poison'||k==='bleed'){
   const lasting=foe&&k==='poison'&&s.relics.includes('evergreen')
   const drop=foe&&k==='poison'&&s.version>=3&&s.ascension>=7?3:1
   detail='Следующий урон — '+(k==='poison'&&foe?poisonTick(owner.status):amount)+' ХП. '+(lasting?'В этом бою Яд не убывает благодаря реликвии «'+RELICS.evergreen.name+'».':'Без новых эффектов осталось '+plural(Math.ceil(amount/drop),'срабатывание','срабатывания','срабатываний')+'.')
  }
  return layer(terms[k].name,(detail?'<p class="status-time">'+detail+'</p>':'')+termCopy(k))
 }
 case 'spirit':return viewSpirit(i)
 case 'mechanic':return heroManual(s.hero)
 case 'heroGuide':return heroManual(hero)
 case 'helpHero':return heroManual(k)
 case 'showHeroSteps':return teachHero()
 case 'log':return layer('Журнал боя',s.log.slice().reverse().map(t=>`<p>${esc(t)}</p>`).join('')||'<p>Сделайте первый ход.</p>')
 case 'potion':{
  const id=s.potions[i],v=POTIONS[id],found=POTIONS[s.reward?.lostPotion]
  if(found)return layer(v.name,`<div class="sceneicon">${potionArt(id)}</div><p>${esc(v.desc)}</p>
   ${banner('Вместо этого зелья')}${line(potionArt(found.id),found.name,esc(found.desc))}
   ${textChips(v.desc+' '+found.desc)}
   ${btn('discardPotion:'+i,'Заменить на «'+found.name+'»','goldBtn')}
   ${btn('back','Оставить как есть','quiet wide')}`,'iteminfo')
  return layer(v.name,`<div class="sceneicon">${potionArt(id)}</div><p>${v.desc}</p>${textChips(v.desc)}`+(s.phase==='battle'?id==='discover'&&s.battle.hand.length>=10?'<p>Сначала освободите место в руке.</p>':id==='reforge'&&!s.battle.hand.length?'<p>В руке нет карт для обмена.</p>':btn('use:'+i,v.target?'Выбрать цель':previewBrews.has(id)?'Посмотреть эффект':'Выпить','goldBtn'):'<p>Можно применить в бою.</p>')+btn('drop:'+i,'Выбросить','quiet health wide'),'iteminfo')
 }
 case 'drop':return layer('Выбросить зелье?',btn('discardPotion:'+i,'Да, освободить слот','purpleBtn'))
 case 'mark':{
  const sheet=layers.pop(),list=sheet.selection
  apothecary(i,list.includes(+j)?list.filter(n=>n!==+j):[...list,+j])
  $('.sheet-body').scrollTop=sheet.top;return
 }
 case 'recast':case 'unearth':return runAction({type:'potion',index:i,choice:a==='unearth'?+j:j.split(',').map(Number)})
 case 'use':spiritFocus=0;if(apothecary(i))return;closeAll();selected=-1;pot=i;if(POTIONS[s.potions[i]].target||previewBrews.has(s.potions[i]))return updateSelection();return cast()
 case 'focus':return focusPath(true)
 case 'guide':return layer('Узлы Шпиля',(s.ascension>=7&&s.layout>=6?line(nodeArt('fight'),'! Засада','Бой с двумя или тремя врагами. За победу ещё 8 монет.'):'')+Object.entries(names).map(([id,name])=>line(nodeArt(id),name,({fight:'Награда за победу и выбор карты.',elite:'Опасный противник. Реликвия гарантирована.',event:'Риск, выбор и неожиданные находки.',rest:'Лечение или золотая карта.',shop:'Карты, реликвии, зелья и удаление карт.',boss:'Две фазы боя. Открывает следующий акт.'})[id])).join(''))
 case 'nodeInfo':{
  const n=s.map.find(v=>v.id===k)
  return toast(`${n.hazard?'Засада · 2–3 врага · +8 монет':names[n.type]} · Этаж ${n.y}${s.path.includes(k)?' · Пройдено':' · Выберите сияющий узел'}`)
 }
 case 'node':return faceNode(k)
 case 'regular':case 'elite':return runAction({type:'node',id:k,empowered:a==='elite'})
 case 'shard':return runAction({type:'shard'})
 case 'seal':return seal()
 case 'codex':codexTab='chapters';codexHero=hero;return codex()
 case 'school':codexHero=k;layers.pop();return codex()
 case 'biome':return biomePage(k)
 case 'codextab':codexTab=k;layers.pop();return codex()
 case 'autoskip':tale.auto=!tale.auto;persist();layers.pop();return codex()
 case 'replay':{
  const [chapter,person]=k.split('-')
  review={key:chapter,hero:person||hero,page:0,reply:null};closeAll();return render()
 }
 case 'advance':return advanceScene()
 case 'skip':return advanceScene(true)
 case 'reply':{
  if(review)review.reply=i
  else if(chooseStory(tale,s,i))persist(true)
  else return
  render()
  if($('.cinema'))$('.cinema').scrollTop=$('.cinema').scrollHeight
  return
 }
 case 'select':return selectCard(i)
 case 'cancel':clearSelection();return updateSelection()
 case 'zoom':return inspect(s.battle.hand[selected],'',true)
 case 'chooseCard':return cast(j?Number(j):undefined,i)
 case 'cast':return cast()
 case 'defense':return defenseDetails()
 case 'target':if(selected>=0||pot>=0)return cast(i)
 // Нажатие на противника без активной карты открывает план его следующего хода.
 case 'intent':return intentDetails(i)
 case 'facet':return intentDetails(0)
 case 'loot':return inspectDrop(i)
 case 'claim':return runAction({type:'take',index:i})
 case 'offer':return inspect(s.reward.cards[i],btn('take:'+i,'Взять в колоду','goldBtn'),false,s.hero)
 case 'version':layers.pop();return shopPreview(i,j==='1')
 case 'compare':return shopPreview(i)
 case 'locate':return $('[data-a="item:'+i+'"]')?.parentElement.scrollIntoView({block:'center',behavior:motion()&&!account.profile.powerSaving?'smooth':'instant'})
 case 'item':{
  const g=s.shop.items[i],v=goods(g),full=g.type==='potion'&&s.potions.length>=potionSlots(s),rich=s.gold>=g.price
  const buy=btn('buy:'+i,full?'Пояс заполнен':!rich?'Не хватает монет':'Купить '+stat('gold',g.price),'goldBtn',!rich||full?'disabled':'')
  if(!rich||full){shopPose='rage';phrase=full?'На поясе тесно! Освободи место для нового зелья.':'Боб в долг не даёт!';render()}
  return g.type==='card'?shopPreview(i):layer(v.name,`<div class="sceneicon">${artFor(g)}</div><p>${esc(v.desc)}</p>${textChips(v.desc)}${full?fullBelt(s)+'<p>Нажмите флакон на поясе и выбросьте его, чтобы освободить место.</p>':''}${buy}`,'iteminfo')
 }
 case 'forge':return stack('deck','smith')
 case 'smith':return smith(+j)
 case 'remove':return stack('deck','forget')
 case 'forget':return inspect(s.deck[+j],btn('erase:'+j,'Удалить '+stat('gold',s.shop.removal),'goldBtn'))
 case 'improve':case 'erase':return runAction({type:a==='improve'?'forge':'remove',index:i})
 case 'reroll':return runAction({type:'reroll'})
 case 'surrender':case 'end':case 'leave':case 'continue':case 'rest':return runAction({type:a})
 case 'eventLore':return eventLore(k)
 case 'eventPick':return eventPicker(i)
 case 'eventCard':return eventPicker(i,j)
 case 'eventApply':return runAction({type:'choose',index:i,...eventSelection(j)})
 case 'eventDuel':return runAction({type:'choose',index:i})
 case 'choose':case 'take':case 'discardPotion':case 'freeze':case 'buy':return runAction({type:a,index:i})
 case 'reload':return location.reload()
 }
}
function recover(error){
 if(!error.status && error.name!=='TypeError')toast(error.message)
 else toast(error.status?error.message:'Не удалось связаться с сервером')
 if(!(error.status||error.name==='TypeError'&&error.message.includes('fetch')))console.error(error)
}
let drag=null,suppress=0,storeHold=null,consumedHold=false
function cancelStoreHold(){
 if(storeHold)clearTimeout(storeHold.timer)
 storeHold=null
}
function holdForDetails(el,e){
 const i=+el.dataset.store
 storeHold={id:e.pointerId,x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
  cancelStoreHold()
  if(!el.isConnected||busy||layers.length)return
  consumedHold=true
  buzz()
  shopPreview(i)
 },455)}
}
// Ускорение на нажатии и следующий click относятся к одному жесту.
// Перехватываем до кнопок и подсказок, даже когда исходной разметки уже нет.
const presses=busyPresses()
document.addEventListener('pointerdown',e=>{
 if(e.button!==0)return
 finishEffects()
 const speeding=busy&&!e.target.closest('.forge-stage')
 const ignore=speeding||!!e.target.closest('.endbtn:disabled')
 presses.down(e,ignore)
 if(!ignore){
  e.target.closest('.goldBtn:enabled')?.classList.toggle('press-glint')
  return
 }
 e.preventDefault()
 e.stopImmediatePropagation()
 if(speeding&&e.isPrimary)rush()
},true)
document.addEventListener('pointerup',e=>presses.up(e),true)
document.addEventListener('pointercancel',e=>presses.cancel(e),true)
document.addEventListener('click',e=>{
 if(!presses.consume(e))return
 e.preventDefault()
 e.stopImmediatePropagation()
},true)
document.addEventListener('pointerdown',e=>{
 if(telegramRequired||e.button!==0||!e.isPrimary||busy)return
 if(by('mixer')&&!e.target.closest('#mixer,[data-a="sound"]'))dismissMix()
 wake()
 consumedHold=false
 cancelStoreHold()
 const row=e.target.closest('[data-store]')
 if(row&&!e.target.closest('.store-freeze'))return holdForDetails(row,e)
 const el=e.target.closest('[data-hand]')
 if(!el)return
 const i=+el.dataset.hand
 el.setPointerCapture(e.pointerId)
 const box=el.getBoundingClientRect()
 drag={el,i,x:e.clientX,y:e.clientY,id:e.pointerId,startX:box.left+box.width/2,startY:box.top+25,
  timer:setTimeout(()=>{if(!drag)return;drag=null;consumedHold=true;buzz();inspect(s.battle.hand[i],'',true)},460)}
})
document.addEventListener('pointermove',e=>{
 if(storeHold&&storeHold.id===e.pointerId&&Math.hypot(storeHold.x-e.clientX,storeHold.y-e.clientY)>9)cancelStoreHold()
 if(!drag||drag.id!==e.pointerId)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)>9||drag.moved){
  if(!drag.moved){
   drag.moved=true
   sound('cardTap')
   clearTimeout(drag.timer)
   drag.el.classList.add('aim-source')
   const state=handState(s,drag.i)
   drag.beast=state.info.spirit
   drag.targeted=state.info.target
   drag.spirit=drag.beast&&drag.targeted&&drag.i===selected?spiritFocus:0
   spiritFocus=drag.spirit
   drag.usable=state.available
   drag.reason=state.reason
   drag.lock=false
   if(drag.usable)buzz()
  }
  const over=document.elementFromPoint(e.clientX,e.clientY)
  const slot=drag.beast?over?.closest('[data-spirit]'):null
  const overSlot=slot?+slot.dataset.slot:null
  if(drag.beast&&drag.overSlot!==overSlot){
   drag.overSlot=overSlot;spiritFocus=overSlot??drag.spirit
   for(const el of root.querySelectorAll('[data-spirit]'))el.classList.toggle('picked',el===slot||drag.targeted&&+el.dataset.slot===spiritFocus)
   if(slot&&drag.usable)buzz()
   showForecast(drag.i,-1)
  }
  const foe=over?.closest('.foe')
  const focus=foe&&(!drag.targeted||canTarget(s,+foe.id.slice(3)))?Number(foe.id.slice(3)):null
  const target=drag.targeted?focus:null
  if(focus!==drag.lock){
   drag.lock=focus
   focusNumbers(focus)
   document.querySelectorAll('.foe').forEach(el=>el.classList.toggle('aim',drag.usable&&canTarget(s,+el.id.slice(3))&&(target===null?drag.targeted:el===foe)))
   showForecast(drag.i,-1,target)
   if(drag.usable&&target!==null)buzz()
  }
  const ready=drag.usable&&dy< -52
  const hint=$('.actionbar>div')
  if(hint){
   const only=drag.beast&&drag.targeted?targetIndices(s).length===1:s.battle.enemies.filter(e=>e.hp>0).length===1
   const spirit=drag.beast&&s.battle.pack.length?spiritNames[s.battle.pack[spiritFocus].kind]:''
   const label=drag.beast&&!spirit?'Сначала призовите духа':!drag.usable?drag.reason:
    drag.beast&&!drag.targeted?(slot?spirits[s.battle.pack[overSlot].kind].name:'Наведите на духа'):!ready?'Тяните вверх для розыгрыша':
    target!==null?(spirit?spirit+' → ':'Цель · ')+ENEMIES[s.battle.enemies[target].id].name:
    spirit?spirit+(only?' · Отпустите, чтобы сыграть':slot?' · Отпустите для выбора':' · Укажите врага'):
    !drag.targeted||only?'Отпустите, чтобы сыграть':'Наведите на противника'
   if(hint.dataset.tip!==label||hint.dataset.focus!==String(focus)){
    hint.dataset.tip=label;hint.dataset.focus=String(focus);hint.className='aim-message'
    const v=cardInfo(s.battle.hand[drag.i],s,focus,spiritFocus)
    hint.innerHTML='<strong>'+typeMark(v.type,'action')+esc(label)+'</strong><small class="action-text">'+cardText(v)+'</small>'
   }
  }
  if(drag.usable)drawAim(drag.startX,drag.startY,e.clientX,e.clientY,target!==null||(drag.beast?!!slot:!drag.targeted&&dy< -52))
 }
})
function release(e){
 if(storeHold?.id===e.pointerId)cancelStoreHold()
 if(!drag||drag.id!==e.pointerId)return
 const d=drag;drag=null;clearTimeout(d.timer)
 if(!d.moved)return
 clearAim()
 d.el.classList.remove('aim-source')
 suppress=performance.now()+240
 const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.foe')
 if(e.type==='pointerup'&&d.y-e.clientY>52){
  selected=d.i;pot=-1
  if(d.beast){
   const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-spirit]')
   if(!slot&&(!d.targeted||!s.battle.pack.length)){spiritFocus=0;updateSelection();toast(s.battle.pack.length?'Выберите духа и нажмите «Сыграть»':'Сначала призовите духа');return}
   spiritFocus=slot?+slot.dataset.slot:d.spirit
  }
  if(!canPlay(s,selected)){updateSelection();toast(d.reason);return}
  const job=cast(target?+target.id.slice(3):undefined)
  job?.catch(recover)
 }else updateSelection()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)finishEffects()})
window.addEventListener('blur',()=>{
 cancelStoreHold()
 if(!drag){focusNumbers(null);return}
 const {timer,moved}=drag;drag=null;clearTimeout(timer);clearAim()
 if(moved)updateSelection()
})
document.addEventListener('pointerup',release)
document.addEventListener('pointercancel',release)
document.addEventListener('click',e=>{
 if(telegramRequired)return
 if(consumedHold&&e.detail){consumedHold=false;return}
 if(busy)return
 if(performance.now()<suppress && e.detail&&e.target.closest('.handcard'))return
 if(e.target===popup)return back()
 // Программное закрытие подсказки не считается касанием для Web Audio.
 if(e.isTrusted)wake()
 const el=e.target.closest('[data-a]')
 if(!el||el.disabled)return
 const command=el.dataset.a.split(':')[0]
 if(['advance','skip','reply','replay'].includes(command))sound('page')
 else if(!['sound','mute','mixclose','improve','select','use','cast','chooseCard','buy','freeze','reroll','rest'].includes(command)&&
  !(command==='target'&&(selected>=0||pot>=0)))sound('click')
 handle(el.dataset.a,el).catch(recover)
})
document.addEventListener('keydown',e=>{
 if(busy&&['Enter',' ','Escape'].includes(e.key)&&$('.forge-stage')){
  // Не дублируем действие нативным нажатием кнопки или автоповтором клавиши.
  e.preventDefault()
  if(!e.repeat)rushForge()
  return
 }
 if(e.key==='Escape'&&!e.repeat)back()
})
document.addEventListener('contextmenu',e=>{if(e.target.closest('.hand,[data-store]'))e.preventDefault()})
preloadSprites()
telegram(back)
observeActivity(value=>{
 if(value&&!active)mountGarlands(stage)
 if(value&&!active&&previous)void checkUpdate()
 active=value
})
function clearSessionView(){
 by('sync-conflict')?.remove()
 $('.coach')?.dismiss()
 $('.png-preview')?.close()
 if(drag){clearTimeout(drag.timer);drag=null;clearAim()}
 cancelStoreHold()
 review=null;previous='';protection=null;recordScore=false
 shopPose='shop';phrase='';endlessHero=''
 clearSelection();closeAll();dismissMix()
}
function telegramGate(){
 if(account.profile)clearSessionView()
 nav(false)
 pauseAudio(true)
 stage.dataset.page='login'
 ambient('login')
 document.documentElement.removeAttribute('data-biome')
 root.innerHTML=`<section class="telegram-gate scroll">
  ${logo}
  <div class="title"><h1 data-text="Шпиль Таверны">Шпиль Таверны</h1>${banner('HSREGINA EDITION')}</div>
  ${mascot('follow','full')}
  <h2>Вход через Telegram</h2>
  <p>Прогресс, герои и рейтинг привязаны к вашему аккаунту Telegram — играйте на телефоне и ПК с одним профилем.</p>
  <a class="goldBtn" href="https://t.me/hsregina_spire_bot/game">⚔️ Открыть в Telegram</a>
 </section>`
}
function showConflict(){
 if(!serverConflict||by('sync-conflict')||telegramRequired)return
 const dialog=document.createElement('dialog')
 dialog.id='sync-conflict'
 dialog.setAttribute('aria-labelledby','sync-title')
 dialog.innerHTML=`<h2 id="sync-title">На другом устройстве есть новый прогресс</h2>
  <p>Продолжить с последнего сохранения в Telegram? Недавние ходы на этом устройстве могут не войти в него.</p>
  ${btn('acceptServer','Принять новый прогресс','goldBtn')}`
 dialog.oncancel=e=>e.preventDefault()
 stage.append(dialog)
 dialog.showModal()
}
async function showAccount(){
  setPowerSaving(account.profile.powerSaving)
  s=account.run
  enteringBiome=s?.phase==='gift'||!!(s?.act<=3&&s.floor===0&&account.story?.current?.key.startsWith('enter'))
  if(s)hero=s.hero
  tale=account.story??=storyState()
  migrateStory(tale)
  tale.choices??={}
  const firstVisit=!tale.seen.includes('prologue')
  const isNewPlayer=firstVisit&&account.profile.runs===0&&!account.run
  if(isNewPlayer)account.profile=markPatchSeen(account.profile)
  if(firstVisit){invite(tale,'prologue',hero);persist(true)}
  if(s){s.shards??=[];s.trueEnding??=false}
  home=!s||(s.phase==='result'&&!tale.current)
  const profile=account.profile,frame=pageMarkup(currentPage())
  // Пока загружаются портреты, старые кнопки уже не относятся к принятому походу.
  root.inert=true
  await waitForSprites(frame)
  if(telegramRequired||profile!==account.profile)return
  root.inert=false
  const display=()=>{
   if(!previous)render(frame)
   if(!$('.coach')&&shouldShowPatchNote(account,{isNewPlayer,hasStory:!!tale.current}))showPatchNotes()
  }
  if(needsName()){
   root.replaceChildren()
   guestBook(display)
  }else display()
  showConflict()
}
window.addEventListener('spire-auth',telegramGate)
window.addEventListener('spire-conflict',showConflict)
window.addEventListener('spire-sync',()=>{
 clearSessionView()
 showAccount().catch(recover)
})
async function init(){
 try{
  mountScenery()
  window.addEventListener('resize',mountMapArt)
  const resizeArt=()=>{mountMapArt();resizeSprites(root)}
  compact.addEventListener('change',resizeArt)
  document.addEventListener('spire-power',resizeArt)
  if(!telegramRequired)await restore(toast,()=>{if(by('sync'))by('sync').textContent=dirty()},()=>!busy&&!drag&&selected<0&&pot<0&&!$('.coach,.guestbook,.png-preview'))
  if(telegramRequired)return telegramGate()
  await showAccount()
 }catch(err){
  root.innerHTML=`<div class="loading"><h2>Шпиль Таверны</h2><p>${esc(err.status?err.message:'Не удалось загрузить профиль. Проверьте соединение и работу сервера.')}</p>${btn('reload','Повторить','purpleBtn')}</div>`
  if(!err.status)console.error(err)
 }
}
init()

