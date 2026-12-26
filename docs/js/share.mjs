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

async function resultCanvas(s){
 const cards=highlights(s.deck,s.hero)
 const relics=s.relics.length>3?[s.relics[0],...s.relics.slice(-2)]:s.relics
 const [hero,avatar,art,badges]=await Promise.all([
  raster(heroArt(s.hero),800,1000),
  loadImage('./assets/hsregina-avatar.png'),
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

 ctx.drawImage(hero,58,162,384,480)
 const mode=s.mode==='daily'?'ЗАБЕГ ДНЯ  ·  '+s.date:'ОБЫЧНЫЙ ПОХОД'+(s.ascension?'  ·  ВОЗВЫШЕНИЕ '+s.ascension:'')
 write(mode,465,224,26,purple,537)
 write(s.trueEnding?'Истинный финал':s.won?'Победа!':'Поражение',462,305,84,s.won?yellow:white,536,'left',true)
 write(HEROES[s.hero].name,465,378,35,gray,530)
 write('ОЧКИ',467,453,25,yellow)
 write(score(s).toLocaleString('ru-RU'),463,536,102,yellow,275,'left',true)
 write('ЭТАЖ',784,453,25,ice)
 write(s.totalFloor+(s.act===4?' / 46':' / 45'),781,536,59,white,215,'left',true)
 rule(626)

 write('Лучшие карты',72,679,36,white,572,'left',true)
 write('В колоде  ·  '+s.deck.length,1006,680,27,gray,324,'right')
 const tileW=296
 const cardStart=(1080-(cards.length*(tileW+22)-22))/2
 cards.forEach((card,i)=>{
  const x=cardStart+i*(tileW+22),y=722
  const c=CARDS[card.id],tone=card.gold?yellow:rarityColor[c.rarity]
  frame(ctx,x,y,tileW,250,20,'#151026',tone,4)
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
  write(c.name,x+tileW/2,y+211,27,card.gold?yellow:white,tileW-23,'center')
 })

 write('Реликвии',72,1033,36,white,470,'left',true)
 write('Собрано  ·  '+s.relics.length,1006,1033,27,gray,324,'right')
 const relStart=(1080-(relics.length*(tileW+22)-22))/2
 relics.forEach((id,i)=>{
  const x=relStart+i*(tileW+22)+tileW/2
  glow(ctx,x,1123,100,'#a855f750')
  ctx.drawImage(badges[i],x-52,1068,104,104)
  write(RELICS[id].name,x,1196,27,white,tileW,'center')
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

export async function shareResult(s,action,toast){
 const share=action==='share'
 const canvas=await resultCanvas(s)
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

