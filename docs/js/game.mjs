import {acts,bosses,allChapters,specific,storyState,invite,track,followUp,merchant,script,chapters} from './story.mjs'
import {cardLore,relicLore,bossLore,sceneArt} from './lore.mjs'
import {createRun,act,available,canShard,canChoose,canPlay,intent,score,cardInfo,HEROES,CARDS,STATUS,RELICS,POTIONS,ENEMIES,EVENTS} from './engine.mjs'
import {heroArt,enemyArt,cardArt,nodeArt,relicArt,potionArt,icon} from './art.mjs'
import {wake,toggleSound,isMuted,sound,burst} from './fx.mjs'
import {account,persist,top,board,syncLabel,refreshDay,restore,start,save,telegram,buzz,nav} from './client.mjs'
import {tavern} from './scenery.mjs'
import {shareResult} from './share.mjs'

const $=q=>document.querySelector(q),by=id=>document.getElementById(id)
const root=by('game'), popup=by('overlay'),stage=by('stage')
const hs='<img class="avatar" alt="HSRegina" src="./assets/hsregina-avatar.png">'
const logo=`<span class="brand">${hs}<strong>HS<span>Regina</span></strong></span>`
const heroes=Object.keys(HEROES)
const names={fight:'Бой',elite:'Элита',rest:'Привал',event:'Событие',shop:'Лавка',boss:'Босс'}
const types={attack:'Атака',skill:'Навык',power:'Талант',curse:'Проклятие',status:'Статус'}
const rarity={common:'Обычная',rare:'Редкая',epic:'Эпическая',legendary:'Легендарная'}
const asset=name=>`./assets/${name}.png`
const mascot=(pose='follow')=>`<img class="mascot" alt="Маскот HSRegina" draggable="false" src="${asset(pose==='base'?'regina-mascot-v2':'pose-'+pose)}">`
const esc=value=>String(value??'').replace(/[<>"'&]/g,c=>`&#${c.charCodeAt(0)};`)
const I=key=>`<span class="ico">${icon(key)}</span>`
const btn=(a,content,cl='',attrs='')=>`<button data-a="${a}" class="${cl}" ${attrs}>${content}</button>`
const ib=(a,key,title,cls='')=>btn(a,I(key),'round '+cls,`aria-label="${title}" title="${title}"`)
const banner=(title)=>`<div class="rule"><span>${title}</span></div>`
const line=(art,title,desc,cls='')=>`<div class="line ${cls}"><span class="mini">${art}</span><div><b>${title}</b><div class="sub">${desc}</div></div></div>`
const stat=(key,v,cls='')=>`<span class="stat ${cls}">${I(key)}${v}</span>`
const soundBtn=()=>ib('sound',isMuted()?'mute':'sound',isMuted()?'Включить звук':'Выключить звук')
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches
let s=null,home=true,hero='keeper',ascension=0,selected=-1,pot=-1,layers=[],busy=false,timer,previous='',shopPose='base',phrase='',period='day',filter='all'
const dirty=syncLabel
let personal=false

let tale,review=null,codexTab='chapters'
const cut=()=>review||tale?.current
function scene(){
 const {key,hero:who,page,reply}=cut(),slides=script(key,who),v=slides[page]
 const boss=bosses[v.part],speaker=HEROES[who]
 const prologue=key==='prologue',last=page===slides.length-1,showBoss=v.lines.some(l=>l.who==='boss')
 const prop=v.item?`<div class="storyitem">${cardArt(v.item)}</div>`:
 v.gifts?`<div class="gifts">${heroes.map(id=>relicArt(HEROES[id].relic)).join('')}</div>`:
 v.gift?`<div class="gifts">${relicArt(speaker.relic)}</div>`:
 `<div class="storyactor">${showBoss?enemyArt(boss):heroArt(who)}</div>`
 const pose=v.lines.find(l=>l.who==='mascot')?.pose||'follow'
 const choices=v.options.length&&reply==null
 return `<section class="cinema scroll"><header>${logo}<div class="grow"></div>${soundBtn()}${btn('skip','Пропустить »','skip')}</header>
 <div class="storyart pic-${v.art}">${sceneArt(v.art)}${mascot(pose)}${prop}</div>
 ${banner(review?'Летопись':prologue?'Пролог · '+(page+1)+' / 3':key==='secret'?'Истинный финал':key==='ending'?'Эпилог':'Акт '+v.part)}
 <h2>${v.title}</h2>
 <div class="dialogue">${v.lines.map(l=>`<div class="bubble ${l.who}"><b>${l.who==='hero'?speaker.name:l.who==='boss'?ENEMIES[boss].name:'Маскот HSRegina'}</b>${l.text}</div>`).join('')}
 ${reply!=null?`<div class="response"><b>${v.options[reply]}</b><p>${v.outcomes[reply]}</p></div>`:''}</div>
 <div class="sceneactions">${choices?v.options.map((o,i)=>btn('reply:'+i,o,i?'purpleBtn':'goldBtn')).join(''):btn('advance',review&&last?'К Летописи':prologue&&last?'Выбрать героя':key.startsWith('before')?'В бой':key==='ending'||key==='secret'?'Итоги похода':'Дальше'+I('right'),'goldBtn')}</div></section>`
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
function codex(){
 const tab=codexTab
 const lists={chapters:['Летопись',allChapters,tale.seen],cards:['Карты',Object.keys(CARDS),tale.cards],relics:['Реликвии',Object.keys(RELICS),tale.relics],bosses:['Боссы',bosses.slice(1),tale.bosses]}
 const total=Object.values(lists).reduce((a,l)=>a+l[1].length,0)
 const done=Object.values(lists).reduce((a,l)=>a+l[2].length,0)
 const [,all,known]=lists[tab]
 const unlocked=all.filter(id=>known.includes(id))
 const label=tab==='chapters'?'Открывайте главы разными героями.':tab==='cards'?'Берите карты в руку или колоду.':tab==='relics'?'Найдите реликвию в походе.':'Для записи в летописи одолейте босса.'
 const body=unlocked.map(id=>{
  if(tab==='chapters'){
   const [key,h]=id.split('-')
   const choice=tale.choices[id]
   let desc=h?HEROES[h].name:'Завязка истории'
   if(choice!=null)desc+=' · «'+script(key,h)[0].options[choice]+'»'
   return btn('replay:'+id,line(h?heroArt(h):icon('book'),chapters[key],esc(desc))+I('play'),'service wide')
  }
  if(tab==='cards')return listing({id},'info:'+id,esc(cardLore[id]))
  if(tab==='relics')return btn('relic:'+id,line(relicArt(id),RELICS[id].name,esc(relicLore[id])),'glass wide')
  return line(enemyArt(id),ENEMIES[id].name,esc(bossLore[id]))
 }).join('')
 layer('Кодекс Таверны',`<div class="codexbar"><b>${done} / ${total}</b><progress value="${done}" max="${total}"></progress><b class="yellow">${Math.floor(done*100/total)}%</b></div>
 <div class="tabs">${Object.entries(lists).map(([id,t])=>btn('codextab:'+id,t[0],tab===id?'active':'')).join('')}</div>
 ${tab==='chapters'?btn('autoskip',I(tale.auto?'check':'play')+(tale.auto?'Автопропуск просмотренных включён':'Показывать все сцены'),'quiet wide'):''}
 <small>Открыто ${unlocked.length} из ${all.length}. ${label}</small>
 ${body}${unlocked.length<all.length?line(icon('lock'),'Не открыто · '+(all.length-unlocked.length),label,'dim'):''}`)
}
function seal(){
 const details={rest:'На привале откажитесь от лечения и ковки.',elite:'На узле элиты выберите усиленный бой. Вместо реликвии получите осколок.',shop:'Выкупите осколок в лавке за 60 монет.'}
 layer('Печать Таверны',`<p>Все три осколка нужно собрать в одном забеге до встречи с Архиличом. Тогда за троном откроется тайный четвёртый акт.</p>
 ${Object.entries(details).map(([k,t])=>line(nodeArt(k),names[k]+(s.shards.includes(k)?' · Получен':''),t,s.shards.includes(k)?'earned':'')).join('')}
 ${s.shards.length===3?line(icon('crown'),'Ключ Таверны собран','Путь за трон открыт.','earned'):''}`)
}
function faceNode(id){
 const n=s.map.find(v=>v.id===id)
 if(n?.type==='elite'&&canShard(s,'elite'))return layer('Испытание Печати',`<div class="sceneicon">${nodeArt('elite')}</div>
 <p>Усиленная элита получает ещё 15% здоровья и 10% урона. За победу вы заберёте осколок вместо реликвии.</p>
 ${btn('elite:'+id,'Сразиться за осколок','goldBtn')}${btn('regular:'+id,'Обычная элита · реликвия','purpleBtn')}`)
 return runAction({type:'node',id})
}
function special(){
 return `<section class="view scroll encounter secretroom">
 ${banner('Тайный акт IV')}<h2>${acts[4]}</h2><div class="archonart">${enemyArt('archon')}</div>
 <h3>${ENEMIES.archon.name}</h3><p>${ENEMIES.archon.desc}</p>
 ${btn('node:'+s.map[0].id,'Повернуть Ключ Таверны','goldBtn')}</section>`
}

function toast(msg){
 const el=by('toast');clearTimeout(timer);el.textContent=msg;el.classList.add('show')
 timer=setTimeout(()=>el.classList.remove('show'),3500)
}
function updateBack(){nav(!!cut()||!!layers.length||!home||selected>=0||pot>=0)}
function layer(title,body,kind=''){
 layers.push({title,body,kind,top:0});drawPopup()
}
function drawPopup(){
 const v=layers.at(-1)
 popup.classList.toggle('open',!!v)
 popup.innerHTML=v?`<section class="sheet ${v.kind}" role="dialog" aria-modal="true" aria-label="${esc(v.title)}">
 <header><h2>${v.title}</h2>${ib('back','close','Закрыть')}</header><div class="scroll sheet-body">${v.body}</div></section>`:''
 root.inert=!!v
 if(v) $('.sheet-body').scrollTop=v.top
 updateBack()
}
function closeAll(){layers=[];drawPopup()}
function back(){
 if(busy)return
 if($('.png-preview'))return $('.png-preview').close()
 if(layers.length){layers.pop();drawPopup();return}
 if(cut())return advanceScene(true)
 if(selected>=0||pot>=0){clearSelection();render();return}
 if(home)return
 if(s.phase==='result'){home=true;render();return}
 pause()
}
function clearSelection(){selected=pot=-1}
function landing(){
 const h=HEROES[hero],r=RELICS[h.relic],active=s&&s.phase!=='result'
 return `<section class="landing scroll">
 <header class="homehead">${btn('stats',logo,'logoBtn')}<span class="grow"></span>${ib('help','help','Как играть')}${soundBtn()}</header>
 <div class="title"><h1>Шпиль Таверны</h1>${banner('HSREGINA EDITION')}</div>
 <div class="showcase">${ib('prev','left','Предыдущий герой','turn')}<div class="fullhero">${heroArt(hero)}</div>${ib('next','right','Следующий герой','turn')}</div>
 <div class="hero-tabs">${heroes.map(id=>btn('hero:'+id,heroArt(id),'portrait '+(hero===id?'active':''),`aria-label="${HEROES[id].name}" aria-pressed="${id===hero}"`)).join('')}</div>
 <div class="hero-details">
 <h2>${h.name} ${stat('hp',h.hp,'health')}</h2>
 <p>${h.desc}</p>
 <div class="starter">${btn('relic:'+h.relic,relicArt(h.relic)+`<span>${r.name}</span>`,'perk')}${btn('starter',I('deck')+'Стартовая колода','perk')}</div>
 </div>
 <div class="launch">
 ${active?`${btn('resume',I('play')+'Продолжить <small>Этаж '+s.totalFloor+'/'+(s.act===4?46:45)+'</small>','goldBtn')}${btn('new','Новый забег','purpleBtn')}`:`${btn('normal',I('sword')+'Обычный поход','goldBtn')}${btn('daily',I('daily')+'Забег дня','purpleBtn')}`}
 </div>
 <nav>${btn('codex',I('book')+'Кодекс')}${btn('collection',I('cards')+'Карты')}${btn('top',I('trophy')+'Рейтинг')}${btn('stats',I('stats')+'Профиль')}</nav></section>`
}
function hud(){
 return `<div class="hud"><header>
 ${ib('pause','menu','Меню похода')}
 <div class="meters">${stat('hp',s.hp+'<small>/'+s.maxHp+'</small>','health')}${stat('gold',s.gold,'yellow')}${stat('floor',s.totalFloor,'ice')}</div>
 ${btn('deck',I('deck')+s.deck.length,'deckcount','aria-label="Колода"')}${soundBtn()}
 </header>
 <div class="belt">${btn('seal',I(s.shards.length===3?'crown':'relic')+s.shards.length+'/3','shards','aria-label="Печать Таверны"')}<div class="relics">${s.relics.map(id=>btn('relic:'+id,relicArt(id),'trinket',`data-relic="${id}" aria-label="${RELICS[id].name}"`)).join('')}</div>
 <div class="potions">${[0,1,2].map(i=>s.potions[i]?btn('potion:'+i,potionArt(s.potions[i]),'bottle '+(pot===i?'on':''),`aria-label="${POTIONS[s.potions[i]].name}"`):`<span class="empty">${I('potion')}</span>`).join('')}</div>
 </div></div>`
}
const mapY=n=>56+88*(15-n.y)
const mapX=n=>48+n.x*69+Math.sin(n.y*1.35+n.x*2)*9
function atlas(){
 if(s.act===4)return special()
 const next=available(s),track=s.map.filter(n=>s.path.includes(n.id)),cur=track.at(-1)
 const paths=s.map.map(n=>n.next.map(id=>{
  const m=s.map.find(v=>v.id===id),x=mapX(n),y=mapY(n),tx=mapX(m),ty=mapY(m)
  return `<path class="${track.includes(n)&&track.includes(m)?'taken':n===cur?'lit':''}" d="M${x} ${y} C${x} ${y-45} ${tx} ${ty+45} ${tx} ${ty}"/>`
 }).join('')).join('')
 const nodes=s.map.map(n=>{
  const current=n===cur,live=next.includes(n),done=track.includes(n)
  return btn(live?'node:'+n.id:'nodeInfo:'+n.id,nodeArt(n.type)+(done?I('check'):''),
   `node ${n.type} ${live?'live':current?'current':done?'visited':n.y<=s.floor?'missed':''}`,`aria-label="${names[n.type]} · этаж ${n.y}" style="top:${mapY(n)}px;left:${mapX(n)/3.72}%"`)
 }).join('')
 return `<section class="atlas"><div class="maphead">
 <div><small>${s.mode==='daily'?'Забег дня · ':''}Акт ${s.act} из 3${s.ascension?' · Возвышение '+s.ascension:''}</small><h2>${acts[s.act]}</h2></div>
 ${ib('guide','map','Легенда карты')}</div>
 <div class="scroll route"><div class="trail">
 <svg class="roads" viewBox="0 0 372 1360" preserveAspectRatio="none"><g>${paths}</g></svg>
 ${Array.from({length:15},(_,i)=>`<span class="floor-no" style="top:${mapY({y:i+1})}px">${i+1}</span>`).join('')}
 ${nodes}
 </div></div>
 <div class="mapfoot">${mascot('walk')}<div><b>${s.shards.length===3?'Ключ собран':s.floor?'Выберите путь':'Газуем в Топ-1!'}</b><small>Нажмите на сияющий узел</small></div>${ib('focus','target','Показать доступный путь')}</div>
 </section>`
}
function focusPath(smooth){
 const el=$('.route'),node=$('.node.live')
 if(el&&node)el.scrollTo({top:node.offsetTop-el.clientHeight*.69,behavior:smooth&&motion()?'smooth':'instant'})
}
function card(c,mode='mini',live=false){
 const v=cardInfo(c,live?s:undefined)
 return `<div class="card ${mode} ${v.rarity} ${v.type} ${v.gold?'golden':''}">
 <div class="pip">${v.cost}</div><div class="illustration">${cardArt(c.id)}</div>
 <div class="card-title">${v.name}${v.gold?' ★':''}</div>
 <div class="card-kind">${types[v.type]}${mode==='full'?' · '+rarity[v.rarity]:''}</div>
 <div class="card-desc">${esc(v.desc)}</div></div>`
}
function listing(c,cmd,detail='',extra=''){
 const v=cardInfo(c)
 return btn(cmd,`<div class="thumbnail">${cardArt(c.id)}<i>${v.cost}</i></div><div class="grow"><b>${v.name}${v.gold?' ★':''}</b><small>${detail||esc(v.desc)}</small></div>${extra}`,`listcard ${v.rarity} ${v.gold?'upgraded':''}`)
}
function statuses(st){return Object.entries(st).filter(([,n])=>n!==0).map(([id,n])=>btn('status:'+id,I(id)+n,'status',`aria-label="${STATUS[id]?.name||id} ${n}"`)).join('')}
function life(v){
 return `<div class="lifebar"><i style="width:${Math.max(0,v.hp/v.maxHp*100)}%"></i><b>${Math.max(0,v.hp)} / ${v.maxHp}</b>${v.block?stat('block',v.block,'barblock'):''}</div>`
}
function battle(){
 const b=s.battle,chosen=b.hand[selected],potion=POTIONS[s.potions[pot]],v=chosen?cardInfo(chosen,s):potion
 const aim=v?.target, living=b.enemies.filter(e=>e.hp>0).length
 const foes=b.enemies.map((e,i)=>{
  if(e.hp<=0)return ''
  const plan=intent(s,e), enemy=ENEMIES[e.id]
  if(b.skip)Object.assign(plan,{label:'Пропуск',damage:0,type:'skip'})
  else if((e.status.poison||0)>=e.hp)Object.assign(plan,{label:'Смерть от яда',damage:0,type:'poison'})
  return `<section id="foe${i}" class="foe ${aim?'aim':''}">
   ${btn('intent:'+i,I(plan.type==='skip'?'clock':plan.type==='poison'?'poison':plan.damage?'sword':plan.block?'block':plan.type==='curse'?'skull':'up')+esc(plan.label),'intent '+(plan.damage?'danger':''),`aria-label="Намерение. ${esc(plan.desc)}"`)}
   ${btn('target:'+i,enemyArt(e.id),'creature',`aria-label="${enemy.name}"`)}
   <div class="foename">${enemy.name}${e.id==='archon'?` · ${e.layers||0}/${e.phase===1?4:3}`:''}${enemy.second?' · '+(e.phase===2?'II':'I'):''}</div>
   ${life(e)}<div class="statuses">${statuses(e.status)}</div>
  </section>`
 }).join('')
 const count=b.hand.length
 const spread=count>=5?75/Math.max(1,count-1):Math.min(25,70/Math.max(1,count-1))
 const hand=b.hand.map((c,i)=>{
  let d=i-(count-1)/2,offset=d*spread
  return btn('select:'+i,card(c,'inhand',true),`handcard ${canPlay(s,i)?'':'tired'} ${selected===i?'chosen':''}`,`aria-label="${CARDS[c.id].name}" style="--dx:${offset}%;--rot:${offset*.117}deg;--dy:${offset*offset*.009}px;--z:${i+1}" data-hand="${i}"`)
 }).join('')
 const counter=s.hero==='keeper'?(chosen?`${b.triplets[chosen.id]||0}/3`:'Триплет'):`${b.chain%3}/3`
 return `<section class="battle">
 <div class="turnhead">${btn('log',I('book')+'Ход '+b.turn,'turnlog')}<span>${b.empowered?'Усиленная элита':names[s.history.at(-1)?.type]||'Бой'} · ${s.act}.${s.floor}</span>${ib('help','help','Правила боя')}</div>
 <div class="enemyrow many${living}">${foes}</div>
 <div class="player">
 <div id="fighter">${heroArt(s.hero)}</div>
 <div class="self"><b>${HEROES[s.hero].name}</b>${life({...s,block:b.block})}
 <div class="statuses">${btn('mechanic',I(s.hero==='keeper'?'star':s.hero==='chrono'?'lightning':'poison')+counter,'status mechanic')}${statuses(b.status)}</div></div>
 </div>
 <div class="actionbar">
 ${v?`<div><strong>${esc(v.name)}${v.gold?' ★':''}</strong><small>${esc(v.desc)}</small></div>${chosen?ib('zoom','search','Увеличить карту'):''}${ib('cancel','close','Отменить выбор')}`:`<div class="hint">${I('up')}<span>Выберите карту или смахните вверх</span></div>${ib('hand','cards','Все карты в руке')}`}
 </div>
 <div class="rowplay">
 <div class="mana">${I('energy')}${b.energy}</div>
 ${v?aim?`<span class="targetprompt">${canPlay(s,selected)||pot>=0?'Укажите врага':'Мало энергии'}</span>`:btn('cast','Сыграть','goldBtn',canPlay(s,selected)||pot>=0?'':'disabled'):`<span class="dim">${count} / 10 в руке</span>`}
 ${btn('end','Конец хода','endbtn')}</div>
 <div class="hand ${count>=5?'fan':''}">${hand||'<p class="dim">Рука пуста</p>'}</div>
 <div class="piles">
 ${btn('pile:draw',`<span class="cardback">${hs}</span> Добор ${b.draw.length}`)}
 ${btn('pile:exhaust',I('fire')+b.exhaust.length,'','aria-label="Сожжено"')}
 ${btn('pile:powers',I('star')+b.powers.length,'','aria-label="Таланты"')}
 ${btn('pile:discard','Сброс '+b.discard.length+I('discard'))}</div>
 </section>`
}


function reward(){
 const r=s.reward
 return `<div class="scroll view prize">
 <div class="reaction">${mascot(s.floor===15?'victory-wheel':'positive-finish')}<div><small>Этаж ${s.totalFloor} пройден</small><h2>${s.floor===15?'Акт пройден!':'Победа!'}</h2>${stat('gold','+'+r.gold,'yellow')}</div></div>
 ${r.shard?line(icon('relic'),'Осколок элиты','Часть Печати Таверны получена.','earned'):''}
 ${r.relic?btn('relic:'+r.relic,line(relicArt(r.relic),RELICS[r.relic].name,RELICS[r.relic].desc),'glass wide'):''}
 ${r.potion?line(potionArt(r.potion),POTIONS[r.potion].name,'Зелье добавлено на пояс'):''}
 ${r.lostPotion?`<p>Пояс полон. ${POTIONS[r.lostPotion].name} не помещается. Выбросьте другое зелье, чтобы забрать его.</p>`:''}
 ${banner('Выберите одну карту')}
 ${r.cards.map((c,i)=>listing(c,'offer:'+i,'',I('plus'))).join('')}
 ${btn('leave','Пропустить награду','quiet wide')}</div>`
}
const goods=({type,id})=>type==='card'?cardInfo(id):type==='relic'?RELICS[id]:POTIONS[id]
const artFor=({type,id})=>type==='card'?cardArt(id):type==='relic'?relicArt(id):potionArt(id)
function shop(){
 const m=s.shop,rm=m.removal
 return `<div class="scroll view shop">
 <div class="reaction">${mascot(shopPose)}<div><small>HSRegina</small><h2>Лавка Маскота</h2><p>${phrase||'Подкрутку заказывали?'}</p></div></div>
 ${!s.shards.includes('shop')?btn('shard',line(icon('relic'),'Осколок лавки','Часть Печати Таверны')+stat('gold',60,'yellow'),'service glass wide shardshop',canShard(s)?'':'disabled'):''}
 ${btn('remove',line(icon('trash'),'Убрать карту',rm==null?'Услуга оказана':'Один раз за визит')+(rm==null?I('check'):stat('gold',rm,'yellow')),'service glass wide',rm==null||s.gold<rm||s.deck.length<=1?'disabled':'')}
 ${m.items.map((g,i)=>`${m.items[i-1]?.type!==g.type?banner({card:'Карты',relic:'Реликвии',potion:'Зелья'}[g.type]):''}
 ${btn('item:'+i,line(artFor(g),goods(g).name,esc(goods(g).desc),g.type==='card'?'goods-card '+goods(g).rarity:'')+(g.sold?I('check'):stat('gold',g.price,s.gold>=g.price?'yellow':'health')),'service wide',g.sold?'disabled':'')}`).join('')}
 </div><div class="sticky">${btn('leave','Вернуться на карту'+I('right'),'purpleBtn')}</div>`
}
function rest(){
 const amount=Math.ceil(s.maxHp*(s.relics.includes('pillow')?.45:.3))
 return `<div class="scroll view encounter"><div class="sceneicon">${nodeArt('rest')}</div>${banner('Передышка')}<h2>Привал в Таверне</h2><p>У огня тепло, но до рассвета мало времени. Успеете что-то одно.</p>
 ${btn('rest',line(icon('hp'),'Отдохнуть',s.hp===s.maxHp?'Здоровье уже на максимуме':`Вернуть ${Math.min(amount,s.maxHp-s.hp)} здоровья · ${s.relics.includes('pillow')?45:30}% от максимума`),'glass option wide',s.hp===s.maxHp&&s.deck.some(c=>!c.gold)?'disabled':'')}
 ${btn('forge',line(icon('star'),'Выковать золотую карту','Улучшить одну карту до конца забега.'),'glass option wide',s.deck.some(c=>!c.gold)?'':'disabled')}
 ${canShard(s)?btn('shard',line(icon('relic'),'Взять осколок огня','Заменяет отдых и ковку. Часть Печати Таверны.'),'glass option wide shardshop'):''}
 ${s.relics.includes('kettle')?'<p>Чайник дополнительно восстановит 6 здоровья.</p>':''}</div>`
}
const eventImages={altar:'toast',wheel:'raffle',coupon:'scam',chat:'shout',jukebox:'gong',library:'library',banquet:'feast',dealer:'allin',coins:'goldleaf',portal:'rift',blacksmith:'hammer',ice:'frostbite',frog:'flask',quill:'read',sub:'banner',moon:'tick',cake:'supper',auction:'gem'}
function eventRoom(){
 const e=EVENTS[s.event.id]
 return `<div class="scroll view encounter"><div class="eventart">${cardArt(eventImages[e.id])}</div>${banner('Событие')}<h2>${e.name}</h2><p>${e.desc}</p>
 ${s.event.outcome!==null?`<div class="outcome">${esc(s.event.outcome)}</div>${btn('continue','Продолжить','goldBtn')}`:e.options.map((o,i)=>btn('choose:'+i,`<div class="grow"><b>${o.label}</b><small>${o.desc}</small></div>${I('right')}`,'glass option wide',canChoose(s,i)?'':'disabled')).join('')}</div>`
}
function plural(n,one,few,many){
 return n+' '+(n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?few:many)
}
function results(){
 const t=s.stats
 return `<section class="scroll view results">${logo}
 <div class="outcome-pose">${mascot(s.won?'victory-wheel':'sad')}</div>
 ${banner(s.mode==='daily'?'Забег дня · '+s.date:'Обычный поход'+(s.ascension?' · '+s.ascension:''))}
 <h1>${s.trueEnding?'Истинный финал':s.won?'Шпиль покорён!':'Поход окончен'}</h1>
 <p>${HEROES[s.hero].name}</p>
 <div class="metrics"><div><b>${s.totalFloor}/${s.act===4?46:45}</b>Этаж</div><div><b class="yellow">${score(s)}</b>Очки</div><div><b>${t.fights}</b>Победы</div></div>
 <div class="resultlinks">${btn('deck',I('deck')+plural(s.deck.length,'карта','карты','карт'))}${btn('relics',I('relic')+plural(s.relics.length,'реликвия','реликвии','реликвий'))}</div>
 ${btn('download',I('download')+'Скачать PNG','goldBtn')}
 ${btn('share',I('share')+'Поделиться','purpleBtn')}
 <div class="resultlinks">${btn('top',I('trophy')+'Рейтинг')}${btn('home',I('home')+'В Таверну')}</div>
 ${account.unlocked?.length?btn('stats','Открыто · '+account.unlocked.map(k=>account.profile.badges[k]).join(', '),'earned'):''}<small id="sync">${dirty()}</small></section>`
}
function render(){
 const page=cut()?'scene':home?'home':s.phase, changed=previous!==page
 const scroll=changed?0:$('.shop')?.scrollTop||0
 const offset=!changed?$('.relics')?.scrollLeft:0
 stage.dataset.page=page
 root.innerHTML=cut()?scene():home?landing():page==='result'?results():hud()+({battle,shop,rest,map:atlas,reward,event:eventRoom}[page])()
 previous=page
 if(page==='map')focusPath(false)
 if(page==='scene'&&motion())$('.cinema').animate([{opacity:.5,transform:'translateY(4px)'},{opacity:1,transform:'none'}],210)
 if(page==='shop')$('.shop').scrollTop=scroll
 if(offset)$('.relics').scrollLeft=offset
 if(changed&&motion())root.animate([{opacity:.55},{opacity:1}],220)
 updateBack()
}
function runAction(action){
 const old=s.phase
 const prev={act:s.act,bosses:s.stats.bosses,phase:old,foe:s.battle?.enemies.find(e=>e.hp>0)?.id}
 const fx=act(s,action)
 track(tale,s,prev,action)
 if(old==='shop'){
  if(action.type==='buy'){shopPose='positive-finish';phrase=s.shop.items.filter(g=>g.sold).length>1?'Подкрутка от Боба!':'Честный ролл, без скама!'}
  if(action.type==='remove'){shopPose='follow';phrase='Минус балласт. Газуем в Топ-1!'}
 }else if(s.phase==='shop'){[shopPose,phrase]=merchant(tale,s)}
 if(action.type==='shard'){shopPose='victory-wheel';phrase='Кажется, я слышу щелчок замка!'}
 if(fx.some(v=>v.type==='shard'))toast(s.shards.length===3?'Ключ Таверны собран!':'Печать Таверны · '+s.shards.length+'/3')
 clearSelection();closeAll();save(s)
 if(old==='battle'&&s.phase!=='battle'&&action.type!=='surrender'){
  busy=true
  root.inert=true
  burst(fx,buzz);buzz('heavy')
  setTimeout(()=>{busy=false;root.inert=false;render()},motion()?610:0)
  return
 }
 render()
 if(s.phase==='battle'&&(old!=='battle'||action.type==='end')){
   sound('draw')
   $('.hand')?.classList.add('dealing')
 }
 if(fx.length)burst(fx,buzz)
}
function inspect(c,action='',live=false){
 const v=cardInfo(c,live?s:undefined), keys=new Set(v.ops.map(([key])=>key))
 if(v.exhaust||c.temp)keys.add('exhaust')
 if(keys.has('poisonAll')||keys.has('multiply')||keys.has('sting'))keys.add('poison')
 if(keys.has('prime'))keys.add('gem')
 if(keys.has('pike'))keys.add('thorns')
 if(s?.hero==='keeper'&&!home)keys.add('triplet')
 const terms=[...keys].filter(k=>STATUS[k]).map(k=>line(icon(k),STATUS[k].name,STATUS[k].desc)).join('')
 const better=cardInfo({...c,gold:true})
 layer(v.name,`${card(c,'full',live)}${action}${!v.gold?`<div class="upgrade"><b>★ Золотая версия · ${better.cost} эн.</b><div>${esc(better.desc)}</div></div>`:''}${terms}`,'cardinfo')
}
const pileNames={draw:'Стопка добора',powers:'Активные таланты',discard:'Сброс',exhaust:'Сожжено',deck:'Колода',hand:'Рука'}
function stack(name='deck',op='look'){
 const list=name==='deck'?s.deck:s.battle[name]
 const options=list.map((c,i)=>({c,i})).filter(({c})=>op!=='smith'||!c.gold)
 if(name==='draw')options.sort((a,b)=>a.c.id.localeCompare(b.c.id))
 layer((op==='smith'?'Выковать ★':op==='forget'?'Убрать карту':pileNames[name])+' · '+options.length,
  (name==='draw'?'<p>Карты показаны без учёта порядка добора.</p>':'')+(options.map(({c,i})=>listing(c,op+':'+name+':'+i,op==='smith'?'★ '+cardInfo({...c,gold:true}).desc:'')).join('')||'<p>Здесь пока пусто.</p>'))
}
function pause(){
 layer('Меню похода',`<div class="resumeLine">${line(heroArt(s.hero),HEROES[s.hero].name,`Акт ${s.act} · Этаж ${s.totalFloor} · ${score(s)} очков`)}</div>
 ${btn('back','Вернуться в игру','goldBtn')}${btn('help','Как играть','purpleBtn')}${btn('codex','Кодекс Таверны','quiet wide')}${btn('home','Сохранить и выйти в Таверну','quiet wide')}${btn('giveup','Завершить забег','quiet health wide')}<small id="sync">${dirty()}</small>`)
}
function help(){
 layer('Как играть',`<div class="reaction">${mascot('follow')}<div><h3>Газуем в Топ-1!</h3><p>Пройдите три акта по 15 этажей. Отправная точка внизу карты.</p></div></div>
 <p>Перед ходом проверьте намерения над врагами. Тап по карте покажет её действие. Затем выберите цель или нажмите «Сыграть». Можно смахнуть карту на цель. Удержание открывает подробности.</p>
 <p>На ход даётся 3 энергии и 5 карт. Остатки руки уходят в сброс, когда заканчиваете ход. Он станет колодой, когда иссякнет добор. Блок гасит урон до начала вашего следующего хода.</p>
 <p>Зелья на поясе применяются бесплатно. Нажмите на реликвию, чтобы узнать её эффект. На привале выбирайте между лечением и улучшением карты.</p>
 ${banner('Герои')}${heroes.map(id=>line(heroArt(id),HEROES[id].name,HEROES[id].desc)).join('')}
 ${banner('Словарь')}${Object.values(STATUS).map(v=>line(icon(v.id),v.name,v.desc)).join('')}`)
}
function profile(){
 const p=account.profile
 layer('Профиль',`${logo}<p>${esc(p.name)}${account.guest?' · Гостевой режим':''}</p>
 <div class="metrics"><div><b>${p.runs}</b>Забеги</div><div><b>${p.best}</b>Рекорд</div><div><b>${p.wins}</b>Победы</div></div>
 <p>Возвышение ${p.ascension} из 5 · Собрано карт ${p.cards.length}</p>
 ${banner('Достижения')}${Object.entries(p.badges).map(([k,name])=>line(icon(p.achievements.includes(k)?'medal':'lock'),name,p.challenges[k],p.achievements.includes(k)?'earned':'dim')).join('')}`)
}
function collection(){
 const p=account.profile
 const list=Object.values(CARDS).filter(c=>filter==='any'||filter===c.hero)
 const tabs=[['all','Общие'],['keeper','Кубок'],['chrono','Время'],['alchemist','Яд'],['any','Все']]
 layer('Коллекция · '+Object.keys(CARDS).length,`<div class="tabs">${tabs.map(([id,n])=>btn('filter:'+id,n,filter===id?'active':'')).join('')}</div>
 <p>Галочкой отмечены карты из колод завершённых походов. Для легендарных карт под замком нужна победа соответствующим героем.</p>
 ${list.map(c=>listing(c,'info:'+c.id,'',c.unlock&&!p.unlocks.includes(c.unlock)?I('lock'):p.cards.includes(c.id)?I('check'):'')).join('')}`)
}
async function leaderboard(){
 const v=period
 layer('Рейтинг',`${logo}<div class="tabs">${[['day','Топ дня'],['week','Неделя'],['all','Зал славы']].map(([id,t])=>btn('period:'+id,t,id===v?'active':'')).join('')}</div>
 ${board.ready?btn('scope',personal?'Рейтинг канала':'Мои результаты','quiet'):''}<div id="ranking">Загрузка…</div>`)
 const target=by('ranking')
 try{
  const {items,date,local}=await top(v,personal)
  target.innerHTML=`<p>${v==='day'?'Забег дня · '+date:v==='week'?'Лучшие результаты с понедельника':'Рекорды всех сезонов'}${local?' · Личные результаты':' · HSRegina'}</p>`+
  (items.length?items.map((t,i)=>`<div class="ranking ${t.me?'me':''}"><b>${i+1}</b>${heroArt(t.hero)}<div class="grow">${t.crown?'<span class="crown">'+I('crown')+'</span> ':''}${esc(t.name)}<small>${t.win?'Победа':'Этаж '+t.floor}</small></div><b class="yellow">${t.score}</b></div>`).join(''):`<div class="reaction">${mascot('sit-grounded')}<p>Здесь пока тихо. Завершите ${v==='day'?'забег дня':'поход'}, чтобы открыть счёт!</p></div>`)
 }catch{target.innerHTML=btn('period:'+v,'Обновить рейтинг','purpleBtn')}
}


async function begin(mode){
 if(busy)return
 busy=true
 try{
  const ticket=await start({mode,hero,ascension:mode==='daily'?0:ascension})
  s=createRun({...ticket,unlocks:account.profile.unlocks});s.startedAt=ticket.startedAt;hero=s.hero;track(tale,s,null)
  clearSelection();closeAll();home=false;save(s);render()
 }finally{busy=false}
}
function selectCard(i){
 if(!s.battle.hand[i])return
 if(i===selected&&canPlay(s,i)&&!cardInfo(s.battle.hand[i],s).target){cast();return}
 selected=i;pot=-1;buzz();render()
}
function cast(target){
 if(selected<0&&pot<0)return
 if(selected>=0&&!canPlay(s,selected))return toast('Не хватает энергии или исчерпан лимит хода')
 const v=pot>=0?POTIONS[s.potions[pot]]:cardInfo(s.battle.hand[selected],s)
 if(v.target&&target==null){
  const enemies=s.battle.enemies.map((e,i)=>e.hp>0?i:-1).filter(i=>i>=0)
  if(enemies.length>1){render();return toast('Укажите врага')}
  target=enemies[0]
 }
 runAction({type:pot>=0?'potion':'play',index:pot>=0?pot:selected,target})
}
function showLevels(){
 const levels=['Базовые условия','У врагов на 10% больше здоровья','Удары врагов на 15% сильнее','После босса вернётся 10% максимума здоровья вместо 25%','Стартовая колода с проклятием','Ещё +14% здоровья и +10% урона врагам']
 layer('Возвышение',`<p>Эффекты уровней суммируются. Победа открывает следующую ступень.</p>
 ${levels.map((text,i)=>btn('level:'+i,`<b>${i}</b><span class="grow">${text}</span>${i>account.profile.ascension?I('lock'):ascension===i?I('check'):''}`,'wide option glass',i>account.profile.ascension?'disabled':'')).join('')}
 ${btn('begin:normal','Начать поход · '+ascension,'goldBtn')}`)
}
async function handle(command){
 if(busy)return
 const [a,k,j]=command.split(':'),i=Number(k)
 if(layers.length)layers.at(-1).top=$('.sheet-body').scrollTop
 switch(a){
 case 'sound': toggleSound();document.querySelector('[data-a="sound"]').outerHTML=soundBtn();return
 case 'back':return back()
 case 'home':closeAll();home=true;clearSelection();render();return
 case 'resume':home=false;hero=s.hero;render();return
 case 'prev':case 'next':case 'hero':
  hero=a==='hero'?k:heroes[(heroes.indexOf(hero)+(a==='next'?1:2))%3];buzz();render();return
 case 'new':return layer('Новый забег',`<p>Начав новый забег, вы потеряете текущий прогресс на этаже ${s.totalFloor}. В рейтинг этот поход не попадёт.</p>${btn('normal','Обычный поход','goldBtn')}${btn('daily','Забег дня','purpleBtn')}`)
 case 'daily':await refreshDay();return layer('Забег дня',`<div class="reaction">${mascot('victory-wheel')}<div><p>Один маршрут для всех. Смена в полночь по Москве.</p></div></div><p>Герой дня — ${HEROES[account.dailyHero].name} · без Возвышения. Все классовые карты открыты. В зачёт идёт лучший результат дня.</p>${btn('begin:daily','Газуем в Топ-1!','goldBtn')}`)
 case 'normal':ascension=account.profile.ascension;if(ascension)return showLevels();return begin('normal')
 case 'level':ascension=i;layers.pop();return showLevels()
 case 'begin':return begin(k)
 case 'starter':return layer('Стартовая колода',HEROES[hero].deck.map(id=>listing({id},'info:'+id)).join(''))
 case 'stats':return profile()
 case 'collection':return collection()
 case 'filter':filter=k;layers.pop();return collection()
 case 'scope':personal=!personal;layers.pop();return leaderboard()
 case 'period':period=k;layers.pop();return leaderboard()
 case 'top':period=s?.mode==='normal'&&!home?'all':'day';return leaderboard()
 case 'help':return help()
 case 'pause':return pause()
 case 'giveup':return layer('Завершить забег?',`<p>Поход закончится поражением. Результат и найденные карты сохранятся.</p>${btn('surrender','Завершить поход','purpleBtn')}${btn('back','Вернуться','quiet wide')}`)
 case 'download':case 'share':
  busy=true
  try{await shareResult(s,a,toast)}finally{busy=false}
  return
 case 'deck':return stack()
 case 'hand':return stack('hand','pick')
 case 'pile':return stack(k)
 case 'look':return inspect(k==='deck'?s.deck[+j]:s.battle[k][+j])
 case 'pick':closeAll();return selectCard(+j)
 case 'info':return inspect({id:k})
 case 'relics':return layer('Реликвии',s.relics.map(id=>line(relicArt(id),RELICS[id].name,RELICS[id].desc)).join(''))
 case 'relic':return layer(RELICS[k].name,`<div class="sceneicon">${relicArt(k)}</div><p>${RELICS[k].desc}</p>`)
 case 'status':return layer(STATUS[k].name,line(icon(k),STATUS[k].name,STATUS[k].desc))
 case 'mechanic':return layer(HEROES[s.hero].name,line(heroArt(s.hero),['Золотой триплет','Цепной разряд','Кровавый самоцвет'][heroes.indexOf(s.hero)],HEROES[s.hero].desc))
 case 'log':return layer('Журнал боя',s.log.slice().reverse().map(t=>`<p>${esc(t)}</p>`).join('')||'<p>Сделайте первый ход.</p>')
 case 'potion':{
  const id=s.potions[i],v=POTIONS[id]
  return layer(v.name,`<div class="sceneicon">${potionArt(id)}</div><p>${v.desc}</p>`+(s.phase==='battle'?btn('use:'+i,v.target?'Выбрать цель':'Выпить','goldBtn'):'<p>Можно применить в бою.</p>')+btn('drop:'+i,'Выбросить','quiet health wide'))
 }
 case 'drop':return layer('Выбросить зелье?',btn('discardPotion:'+i,'Да, освободить слот','purpleBtn'))
 case 'use':closeAll();selected=-1;pot=i;if(POTIONS[s.potions[i]].target)return render();return cast()
 case 'focus':return focusPath(true)
 case 'guide':return layer('Узлы Шпиля',Object.entries(names).map(([id,name])=>line(nodeArt(id),name,({fight:'Награда за победу и выбор карты.',elite:'Опасный противник. Реликвия гарантирована.',event:'Риск, выбор и неожиданные находки.',rest:'Лечение или золотая карта.',shop:'Карты, реликвии, зелья и удаление карт.',boss:'Две фазы боя. Открывает следующий акт.'})[id])).join(''))
 case 'nodeInfo':{
  const n=s.map.find(v=>v.id===k)
  return toast(`${names[n.type]} · Этаж ${n.y}${s.path.includes(k)?' · Пройдено':' · Выберите сияющий узел'}`)
 }
 case 'node':return faceNode(k)
 case 'regular':case 'elite':return runAction({type:'node',id:k,empowered:a==='elite'})
 case 'shard':return runAction({type:'shard'})
 case 'seal':return seal()
 case 'codex':codexTab='chapters';return codex()
 case 'codextab':codexTab=k;layers.pop();return codex()
 case 'autoskip':tale.auto=!tale.auto;persist();layers.pop();return codex()
 case 'replay':{
  const [chapter,person]=k.split('-')
  review={key:chapter,hero:person||hero,page:0,reply:null};closeAll();return render()
 }
 case 'advance':return advanceScene()
 case 'skip':return advanceScene(true)
 case 'reply':{
  const scene=cut()
  scene.reply=i
  if(!review){tale.choices[specific(scene.key,scene.hero)]=i;persist(true)}
  render()
  if($('.cinema'))$('.cinema').scrollTop=$('.cinema').scrollHeight
  return
 }
 case 'select':return selectCard(i)
 case 'cancel':clearSelection();return render()
 case 'zoom':return inspect(s.battle.hand[selected],'',true)
 case 'cast':return cast()
 case 'target':if(selected>=0||pot>=0)return cast(i)
 // Нажатие на противника без активной карты открывает план его следующего хода.
 case 'intent':{
  const e=s.battle.enemies[i],d=ENEMIES[e.id],plan=intent(s,e)
  return layer(d.name,`${line(enemyArt(e.id),plan.label,plan.desc)}${s.battle.skip?'<p>Противник пропустит ход.</p>':(e.status.poison||0)>=e.hp?'<p>Яд убьёт врага до действия.</p>':''}${d.desc?`<p>${esc(d.desc)}</p>`:''}${Object.keys(e.status).map(key=>line(icon(key),STATUS[key].name+' '+e.status[key],STATUS[key].desc)).join('')}`)
 }
 case 'offer':return inspect(s.reward.cards[i],btn('take:'+i,'Взять в колоду','goldBtn'))
 case 'item':{
  const g=s.shop.items[i],v=goods(g),full=g.type==='potion'&&s.potions.length>=3,rich=s.gold>=g.price
  const buy=btn('buy:'+i,full?'Пояс заполнен':!rich?'Не хватает монет':'Купить '+stat('gold',g.price),'goldBtn',!rich||full?'disabled':'')
  if(!rich||full){shopPose='rage';phrase='Боб в долг не даёт!';render()}
  return g.type==='card'?inspect({id:g.id},buy):layer(v.name,`<div class="sceneicon">${artFor(g)}</div><p>${v.desc}</p>${buy}`)
 }
 case 'forge':return stack('deck','smith')
 case 'smith':return inspect({...s.deck[+j],gold:true},btn('improve:'+j,'Выковать ★','goldBtn'))
 case 'remove':return stack('deck','forget')
 case 'forget':return inspect(s.deck[+j],btn('erase:'+j,'Удалить '+stat('gold',s.shop.removal),'goldBtn'))
 case 'improve':case 'erase':return runAction({type:a==='improve'?'forge':'remove',index:i})
 case 'surrender':case 'end':case 'leave':case 'continue':case 'rest':return runAction({type:a})
 case 'choose':case 'take':case 'discardPotion':case 'buy':return runAction({type:a,index:i})
 case 'reload':return location.reload()
 }
}
function recover(error){
 if(!error.status && error.name!=='TypeError')toast(error.message)
 else toast(error.status?error.message:'Не удалось связаться с сервером')
 if(!(error.status||error.name==='TypeError'&&error.message.includes('fetch')))console.error(error)
}
let drag=null,suppress=0
document.addEventListener('pointerdown',e=>{
 if(busy||e.button!==0||!e.isPrimary)return
 wake()
 const el=e.target.closest('[data-hand]')
 if(!el)return
 const i=+el.dataset.hand
 el.setPointerCapture(e.pointerId)
 drag={el,i,x:e.clientX,y:e.clientY,id:e.pointerId,
  timer:setTimeout(()=>{if(!drag)return;drag=null;suppress=performance.now()+430;buzz();inspect(s.battle.hand[i],'',true)},460)}
})
document.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)>9||drag.moved){
  drag.moved=true;clearTimeout(drag.timer)
  drag.el.style.zIndex=90
  drag.el.style.translate=`${dx}px ${dy}px`
  drag.el.style.pointerEvents='none'
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.foe')
  document.querySelectorAll('.foe').forEach(el=>el.classList.toggle('aim',target===el))
 }
})
function release(e){
 if(!drag||drag.id!==e.pointerId)return
 const d=drag;drag=null;clearTimeout(d.timer)
 if(!d.moved)return
 suppress=performance.now()+300
 const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.foe')
 if(e.type==='pointerup'&&d.y-e.clientY>52){
  selected=d.i;pot=-1
  try{if(canPlay(s,selected))cast(target?+target.id.slice(3):undefined);else{render();toast('Мало энергии')}}catch(err){render();recover(err)}
 }else render()
}
document.addEventListener('pointerup',release)
document.addEventListener('pointercancel',release)
document.addEventListener('click',e=>{
 if(performance.now()<suppress && e.detail)return
 if(e.target===popup)return back()
 const el=e.target.closest('[data-a]')
 if(!el||el.disabled)return
 if(el.dataset.a!=='sound')sound('click')
 handle(el.dataset.a).catch(recover)
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')back()})
document.addEventListener('contextmenu',e=>{if(e.target.closest('.hand'))e.preventDefault()})
by('room').innerHTML=tavern()
by('walls').innerHTML=tavern().replaceAll('id="','id="wide-').replaceAll('url(#','url(#wide-').replaceAll('href="#','href="#wide-')
telegram(back)
async function init(){
 try{
  await restore(toast,()=>{if(by('sync'))by('sync').textContent=dirty()})
  s=account.run
  if(s)hero=s.hero
  tale=account.story??=storyState()
  if(!tale.seen.includes('prologue')){invite(tale,'prologue',hero);persist(true)}
  if(s){s.shards??=[];s.trueEnding??=false}
  home=!s||(s.phase==='result'&&!tale.current)
  render()
 }catch(err){
  root.innerHTML=`<div class="loading"><h2>Шпиль Таверны</h2><p>${esc(err.status?err.message:'Не удалось загрузить профиль. Проверьте соединение и работу сервера.')}</p>${btn('reload','Повторить','purpleBtn')}</div>`
  if(!err.status)console.error(err)
 }
}
init()

