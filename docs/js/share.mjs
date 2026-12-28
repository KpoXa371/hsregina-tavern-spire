import {journalOutcome,readLoadout,normalizeHeroName} from './records.mjs'
import {rank,lastFloor} from './limits.mjs'
import {score,HEROES,CARDS,RELICS} from './engine.mjs'
import {heroArt,cardArt,relicArt} from './art.mjs'

const filename='HSRegina-Spire.png'
const weight={common:0, rare:1, epic:2, legendary:3}
function highlights(deck,hero){
 const best=new Map()
 for(const c of deck){
  const card=CARDS[c.id]
  if(!card||card.type==='curse'||card.type==='status')continue
  if(!best.has(c.id)||c.gold)best.set(c.id,c)
 }
 const value=c=>weight[CARDS[c.id].rarity]*2+(c.gold?3:0)+(CARDS[c.id].hero===hero ? .5 : 0)
 return [...best.values()].sort((a,b)=>value(b)-value(a)).slice(0,3)
}
function loadImage(src){
 return new Promise((resolve,reject)=>{
  const image=new Image()
  image.onload=()=>resolve(image)
  image.onerror=()=>reject(new Error('Не удалось загрузить иллюстрацию'))
  image.src=src
 })
}
// Встроенный SVG масштабирует CSS. Для растеризации задаём размер явно.
function raster(svg,w,h){
 const source=svg.replace('<svg ','<svg width="'+w+'" height="'+h+'" ')
 return loadImage('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(source))
}
function frame(ctx,x,y,w,h,r,fill,edge,width=2){
 ctx.beginPath()
 if(ctx.roundRect) ctx.roundRect(x,y,w,h,r)
 else{
  ctx.moveTo(x+r,y)
  ctx.arcTo(x+w,y,x+w,y+h,r)
  ctx.arcTo(x+w,y+h,x,y+h,r)
  ctx.arcTo(x,y+h,x,y,r)
  ctx.arcTo(x,y,x+w,y,r)
  ctx.closePath()
 }
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
}
function glow(ctx,x,y,r,color){
 const light=ctx.createRadialGradient(x,y,0,x,y,r)
 light.addColorStop(0,color)
 light.addColorStop(1,'transparent')
 ctx.fillStyle=light
 ctx.fillRect(x-r,y-r,2*r,2*r)
}
function spark(ctx,x,y,r,color){
 ctx.fillStyle=color
 ctx.beginPath()
 for(let i=0;i<8;i++){
  const radius=i%2?r*.24:r,angle=i*Math.PI/4
  ctx.lineTo(x+Math.cos(angle)*radius*.78,y+Math.sin(angle)*radius)
 }
 ctx.closePath()
 ctx.fill()
}

const titleFont='"Russo One","Arial Black","Segoe UI",sans-serif'
const bodyFont='Inter,"Segoe UI",Arial,sans-serif'
const yellow='#fde047', purple='#c084fc', white='#faf6ff', gray='#d5c9e8', ice='#38bdf8'
const rarityColor={common:'#9986b2',rare:ice,epic:purple,legendary:'#facc15'}

function ellipse(ctx,x,y,rx,ry,fill,edge,width=1){
 ctx.beginPath()
 ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI)
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
}

function dais(ctx,won){
 const gold=ctx.createLinearGradient(51,0,471,0)
 for(const [x,color] of [[0,'#763b29'],[.1,'#ffb84b'],[.24,'#fff7b2'],[.47,'#d37b26'],[.53,'#ffbb3c'],[.78,'#fff5b4'],[.94,'#e68c46'],[1,'#723544']])gold.addColorStop(x,color)
 const stone=ctx.createRadialGradient(261,632,0,261,635,210)
 stone.addColorStop(0,won?'#c16c66':'#70538d')
 stone.addColorStop(1,'#392047')
 glow(ctx,254,412,260,won?'#ffbd55aa':'#be8cff8a')
 glow(ctx,167,325,174,'#ffbc5f86')
 for(const r of [184,190])ellipse(ctx,261,415,r,r,null,'#ffcf8177',r===184?1.5:3)
 for(let i=0;i<36;i++){
  const a=i*Math.PI/18
  spark(ctx,261+190*Math.cos(a),415+190*Math.sin(a),i%3?3:7,'#ffda88')
 }
 glow(ctx,261,611,212,'#f59b4673')
 ellipse(ctx,261,663,213,30,'#110921ab')
 ellipse(ctx,261,651,210,31,'#38233d',gold,4)
 ellipse(ctx,261,645,210,31,'#572c44',gold,2)
 ellipse(ctx,261,635,210,31,stone,gold,6)
 ellipse(ctx,261,635,186,23,null,'#ffe8a293',2)
 for(const x of [70,261,452])spark(ctx,x,x===261?673:656,x===261?13:8,'#fff3b6')
}

// Границы видимой части двух исходных PNG. Один масштаб по обеим осям,
// подошвы опираются на подиум, а заколка и штурвал остаются в кадре.
function mascotOnDais(ctx,portrait,won){
 const [x0,y0,y1,w,h]=won?[424,52,1599,922,1706]:[478,62,1594,915,1719]
 const cx=x0*portrait.naturalWidth/w,top=y0*portrait.naturalHeight/h,bottom=y1*portrait.naturalHeight/h
 const scale=466/(bottom-top)
 const layer=document.createElement('canvas')
 layer.width=Math.ceil(portrait.naturalWidth*scale)
 layer.height=Math.ceil(portrait.naturalHeight*scale)
 const sprite=layer.getContext('2d')
 sprite.imageSmoothingQuality='high'
 sprite.drawImage(portrait,0,0,portrait.naturalWidth*scale,portrait.naturalHeight*scale)
 sprite.globalCompositeOperation='source-atop'
 sprite.fillStyle='#ffbd580a'
 sprite.fillRect(0,0,layer.width,layer.height)
 const x=Math.round(172-cx*scale),y=Math.round(643-bottom*scale)
 if(won){
  ellipse(ctx,146,628,32,7,'#160d26c9')
  ellipse(ctx,222,641,30,7,'#160d26c9')
 }else ellipse(ctx,166,641,49,8,'#160d26c9')
 const outline=document.createElement('canvas')
 outline.width=layer.width
 outline.height=layer.height
 const ink=outline.getContext('2d')
 ink.drawImage(layer,0,0)
 ink.globalCompositeOperation='source-in'
 // Две цветные кромки на том же трафарете без размытия большого PNG.
 for(const [dx,color] of [[-5,'#c68bff'],[5,'#ffce61']]){
  ink.fillStyle=color
  ink.fillRect(0,0,outline.width,outline.height)
  ctx.drawImage(outline,x+dx,y)
 }
 ink.fillStyle='#201326'
 ink.fillRect(0,0,outline.width,outline.height)
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6
  ctx.drawImage(outline,x+2.6*Math.cos(angle),y+2.6*Math.sin(angle))
 }
 ctx.drawImage(layer,x,y)
 for(const [sx,sy,r] of [[88,254,11],[291,214,9],[80,517,7],[260,449,7],[449,337,11]])spark(ctx,sx,sy,r,'#ffe498')
}

// Исторический снимок не содержит данных боя или полной колоды. Не пересчитываем
// старый счёт по новым правилам и не подменяем его результатом текущего похода.
export function journalCard(t){
 const data=readLoadout(t.loadout,t.hero)
 return {hero:t.hero,date:t.date,mode:t.mode,ascension:t.ascension||0,totalFloor:t.floor,
  act:t.act||(t.crown||t.floor>45+Number(t.ascension===15)?4:3),won:!!t.win,trueEnding:!!t.win&&!!t.crown,
  score:t.score,streak:t.streak||0,outcome:journalOutcome(t),deck:data?.cards||[],deckSize:data?.deckSize,
  relics:data?.relics||[],relicCount:t.relicCount??data?.relics.length}
}
async function resultCanvas(s,streak,journal,name){
 const cards=journal?s.deck.slice(0,3):highlights(s.deck,s.hero)
 const relics=s.relics.length>3?[s.relics[0],...s.relics.slice(-2)]:s.relics
 const [hero,avatar,portrait,art,badges]=await Promise.all([
  raster(heroArt(s.hero),800,1000),
  loadImage('./assets/hsregina-avatar.png'),
  loadImage(new URL(s.won?'../assets/pose-victory-wheel.png':'../assets/pose-sad.png',import.meta.url).href),
  Promise.all(cards.map(c=>raster(cardArt(c.id),608,380))),
  Promise.all(relics.map(id=>raster(relicArt(id),256,256))),
  document.fonts?.ready
 ])
 const canvas=document.createElement('canvas')
 canvas.width=1080
 canvas.height=1350
 const ctx=canvas.getContext('2d')
 function write(value,x,y,size,color=white,width=918,align='left',heading=false){
  const str=String(value)
  ctx.textAlign=align
  ctx.textBaseline='middle'
  ctx.fillStyle=color
  const font=heading?titleFont:bodyFont
  const face=heading?'400 ':'700 '
  ctx.font=face+size+'px '+font
  const measured=ctx.measureText(str).width
  if(measured>width)ctx.font=face+Math.floor(size*width/measured)+'px '+font
  ctx.fillText(str,x,y,width)
 }
 function rule(y){
  const line=ctx.createLinearGradient(64,y,1016,y)
  line.addColorStop(0,'#a855f733')
  line.addColorStop(.5,'#c084fc')
  line.addColorStop(1,'#a855f733')
  ctx.fillStyle=line
  ctx.fillRect(64,y,952,2)
  spark(ctx,540,y+1,12,yellow)
 }
 const bg=ctx.createLinearGradient(0,0,350,1350)
 bg.addColorStop(0,'#151026')
 bg.addColorStop(.5,'#211335')
 bg.addColorStop(1,'#0d0a18')
 ctx.fillStyle=bg
 ctx.fillRect(0,0,1080,1350)
 glow(ctx,266,377,492,'#a855f78c')
 glow(ctx,935,77,440,'#a855f738')
 glow(ctx,150,1290,430,'#38bdf81f')
 // Звёзды на верхней части открытки, без случайности при повторном скачивании.
 for(let i=0;i<48;i++){
  const x=61+(i*113)%960,y=60+(i*307)%507
  if(y>145&&x<480) spark(ctx,x,y,2+i%8,i%2?'#fde04790':'#c084fcbe')
 }
 frame(ctx,24,24,1032,1302,35,null,'#a855f789',3)
 frame(ctx,33,33,1014,1284,29,null,'#c084fc4d',1.5)
 for(const x of [44,1036])for(const y of [44,1306])spark(ctx,x,y,11,yellow)
 frame(ctx,70,62,81,81,40,'#151026',purple,4)
 ctx.save()
 ctx.clip()
 ctx.drawImage(avatar,70,62,81,81)
 ctx.restore()
 write('Шпиль Таверны',174,105,47,white,475,'left',true)
 write('HSRegina',1004,105,46,purple,294,'right',true)
 rule(162)

 dais(ctx,s.won)
 ctx.drawImage(hero,204,298,286,357.5)
 mascotOnDais(ctx,portrait,s.won)
 const endless=s.mode==='endless',summit=!endless&&s.won&&s.ascension===15
 const ordinary=journal&&s.date?'ПОХОД  ·  '+s.date:'ОБЫЧНЫЙ ПОХОД'
 const mode=endless?'БЕСКОНЕЧНЫЙ ШПИЛЬ  ·  АКТ '+s.act:s.mode==='daily'?'ЗАБЕГ ДНЯ  ·  '+s.date:ordinary+(!summit&&s.ascension?'  ·  ВОЗВЫШЕНИЕ '+rank[s.ascension]:'')
 write(name,511,206,35,white,493)
 write(mode,511,260,26,purple,summit?350:491)
 if(summit){
   frame(ctx,876,233,124,52,21,'#802526','#ffbd4c',3)
   write('🔥 XV',938,261,30,yellow,110,'center',true)
 }
 write(endless&&s.won?'Выход с трофеем':s.trueEnding?'Истинный финал':s.won?'Победа!':'Поражение',508,343,84,s.won?yellow:white,499,'left',true)
 write(HEROES[s.hero].name,511,419,35,gray,493)
 write('ОЧКИ',511,502,25,yellow)
 write((journal?s.score:score(s)).toLocaleString('ru-RU'),508,583,85,yellow,256,'left',true)
 write('ЭТАЖ',803,502,25,ice)
 write(endless?String(s.totalFloor):s.totalFloor+' / '+lastFloor(s),800,583,59,white,204,'left',true)
 if(s.won&&streak>=2){
  const fire=ctx.createLinearGradient(511,640,1001,684)
  fire.addColorStop(0,'#8e321c')
  fire.addColorStop(1,'#461329')
  frame(ctx,511,639,490,49,22,fire,'#ffb03d',2)
  // Рисуем пламя вектором. В старых WebView у шрифтов часто нет цветных эмодзи.
  ctx.save()
  ctx.translate(552,664)
  ctx.fillStyle='#ff892b'
  ctx.beginPath()
  ctx.moveTo(-2,-18)
  ctx.bezierCurveTo(8,-13,4,-7,11,-4)
  ctx.lineTo(13,-9)
  ctx.bezierCurveTo(21,8,7,17,0,17)
  ctx.bezierCurveTo(-15,16,-18,4,-11,-6)
  ctx.lineTo(-8,-2)
  ctx.bezierCurveTo(-4,-6,1,-7,-2,-18)
  ctx.fill()
  ctx.fillStyle='#fff284'
  ctx.beginPath()
  ctx.moveTo(1,-5)
  ctx.bezierCurveTo(-1,4,-13,6,-3,14)
  ctx.bezierCurveTo(7,18,11,7,1,-5)
  ctx.fill()
  ctx.restore()
  write('СЕРИЯ ПОБЕД · '+streak,767,665,28,'#fff2b5',371,'center',true)
  spark(ctx,964,663,10,yellow)
 }
 if(journal&&!s.won)write(s.outcome,511,661,26,gray,491)
 rule(708)

 write('Лучшие карты',72,754,36,white,572,'left',true)
 if(journal&&!cards.length)write('Карты в этом походе не записаны',540,895,31,gray,915,'center')
 if(!journal||s.deckSize!=null)write('В колоде  ·  '+(journal?s.deckSize:s.deck.length),1006,755,27,gray,324,'right')
 const tileW=296
 const cardStart=(1080-(cards.length*(tileW+22)-22))/2
 cards.forEach((card,i)=>{
  const x=cardStart+i*(tileW+22),y=791
  const c=CARDS[card.id],tone=card.gold?yellow:rarityColor[c.rarity]
  frame(ctx,x,y,tileW,232,20,'#151026',tone,4)
  ctx.save()
  ctx.clip()
  ctx.drawImage(art[i],x,y,tileW,185)
  const shadow=ctx.createLinearGradient(0,y+141,0,y+185)
  shadow.addColorStop(0,'transparent')
  shadow.addColorStop(1,'#151026')
  ctx.fillStyle=shadow
  ctx.fillRect(x,y+141,tileW,45)
  ctx.restore()
  if(card.gold){
   frame(ctx,x+tileW-58,y+10,47,47,23,'#151026',yellow)
   write('★',x+tileW-34,y+33,31,yellow,42,'center')
  }
  write(c.name,x+tileW/2,y+207,27,card.gold?yellow:white,tileW-23,'center')
 })

 write('Реликвии',72,1067,36,white,470,'left',true)
 if(journal&&!relics.length)write(s.relicCount===0?'Без реликвий':'Реликвии в этом походе не записаны',540,1150,30,gray,915,'center')
 if(!journal||s.relicCount!=null)write('Собрано  ·  '+(journal?s.relicCount:s.relics.length),1006,1068,27,gray,324,'right')
 const relStart=(1080-(relics.length*(tileW+22)-22))/2
 relics.forEach((id,i)=>{
  const x=relStart+i*(tileW+22)+tileW/2
  glow(ctx,x,1140,100,'#a855f750')
  ctx.drawImage(badges[i],x-48,1094,96,96)
  write(RELICS[id].name,x,1210,27,white,tileW,'center')
 })
 rule(1238)
 write('Таверна HSRegina',72,1278,27,purple,454)
 write('twitch.tv/hsregina',1006,1278,27,gray,454,'right')
 return canvas
}

function saveLocal(blob){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob)
 link.download=filename
 link.rel='noopener'
 document.body.append(link)
 link.click()
 link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}

export async function shareResult(s,action,toast,streak=0,heroName=''){
 const share=action==='share'
 const journal=action==='journal'
 if(journal){s=journalCard(s);streak=s.streak}
 // Исторические записи могут содержать прежнее имя. Берём только актуальную подпись игрока.
 const canvas=await resultCanvas(s,streak,journal,normalizeHeroName(heroName)||'Странник')
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob){toast('Не удалось создать PNG. Попробуйте ещё раз.');return}
 if(share && navigator.share && typeof File!=='undefined'){
  const files=[new File([blob],filename,{type:'image/png'})]
  try{
   if(!navigator.canShare||navigator.canShare({files})){
    await navigator.share({files,title:'Шпиль Таверны · HSRegina'})
    return
   }
  }catch(err){
   if(err.name==='AbortError')return
  }
 }
 if(window.Telegram?.WebApp?.initData){
  const preview=document.createElement('dialog')
  const pic=document.createElement('img'), note=document.createElement('p'), close=document.createElement('button')
  preview.className='png-preview'
  pic.src=URL.createObjectURL(blob)
  pic.alt='Итоги похода'
  note.textContent='Удерживайте картинку, чтобы сохранить её или отправить в чат.'
  close.className='purpleBtn'
  close.textContent='Готово'
  close.onclick=()=>preview.close()
  preview.onclose=()=>{URL.revokeObjectURL(pic.src);preview.remove()}
  preview.append(pic,note,close)
  document.body.append(preview)
  preview.showModal()
 }
 saveLocal(blob)
 if(share)toast('Скачиваем PNG. Прикрепите его в чате Telegram.')
}
