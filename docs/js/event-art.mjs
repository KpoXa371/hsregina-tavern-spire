import {EVENTS} from './content.mjs'
import {expansionScenes} from './expansion-event-art.mjs'

// Координаты разворота 360 × 200. Горизонт на y=126, свет падает сверху слева.
const ink='#201326',night='#100c25',paper='#fff4c9',peach='#ffac67',wine='#e23462',sky='#78e9ff',mint='#78ffcd'
const gold='url(#ev-au)',steel='url(#ev-ag)',wood='url(#ev-oak)',red='url(#ev-red)',purple='url(#ev-plum)',glass='url(#ev-glass)',parchment='url(#ev-paper)'
const paint=(fill,w,line)=>`fill="${fill}"${w?` stroke="${line}" stroke-width="${w}"`:''}`
const p=(d,c=gold,w=2.2,line=ink)=>`<path d="${d}" ${paint(c,w,line)}/>`
// Одномерные линии не имеют площади для objectBoundingBox-градиента.
const l=(d,c=ink,w=1.8)=>p(d,'none',w,c===gold?'#ffd66b':c===steel?'#cedef4':c)
const r=(x,y,w,h,c,round=1,b=2,line=ink)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}" ${paint(c,b,line)}/>`
const o=(x,y,rx,ry,c,w=0,line=ink)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${paint(c,w,line)}/>`
const dot=(x,y,size,c,w,line)=>o(x,y,size,size,c,w,line)
const g=(x,y,a,s,d)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${d}</g>`
const pair=d=>d+`<g transform="translate(360) scale(-1 1)">${d}</g>`
const fade=(opacity,d)=>`<g opacity="${opacity}">${d}</g>`
const motion=(cls,d)=>`<g class="ev-${cls}">${d}</g>`
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const write=(x,y,msg,px=12,c=ink)=>`<text x="${x}" y="${y}" font-family="Inter,sans-serif" font-weight="900" font-size="${px}" fill="${c}" text-anchor="middle">${msg}</text>`
const light=(x,y,w,h=w,color='amber')=>o(x,y,w,h,`url(#ev-${color})`)
const glint=(x,y,s=1,c=paper)=>g(x,y,0,s,p('M0-10 2-2 7 0 2 2 0 10-2 2-7 0-2-2Z',c,0))
const shadow=(x=180,y=162,s=100)=>o(x,y,s,10,'#100923aa')
const diamond=(x,y,c=sky,s=1)=>g(x,y,0,s,p('M0-15 11-2 0 15-11-2Z',c)+p('M0-13 9-2 0-5-9-2Z',paper,0)+p('M0-5 10-2 0 13Z','#1d0f7877',0))
const flame=(x,y,size=1,blue=false)=>g(x,y,0,size,motion('flame',light(0,-12,43,50,blue?'frost':'amber')+
 p('M-3-39Q1-22-9-19L-10-25C-32 6 22 11 13-21L10-16Q10-29-3-39Z',blue?sky:'#ff692d',0)+
 p('M0-25Q0-17-5-13C-17 1 11 5 7-11L5-9Z',paper,0)))
const candle=(x,y,s)=>g(x,y,0,s,r(-7,-27,14,30,parchment,3)+p('M-8-27Q-7-32 7-28V-16Q5-12 3-23L-2-21-3-11-8-13Z',paper,1.3)+l('M0-27V-35')+flame(0,-31,.58))
const cogs=(x,y,s=1,a=0)=>g(x,y,a,s,many(10,i=>g(0,0,i*36,1,p('M-5-24-4-34H4L5-24',gold,1.6)))+dot(0,0,26,wood,2.4)+dot(0,0,19,ink,2,peach)+many(5,i=>g(0,0,i*72,1,l('M0-20V0','#bd6e47',6)))+dot(0,0,9,gold,2)+dot(0,0,4,ink))
const coin=(x,y,s=1,a=0)=>g(x,y,a,s,dot(0,0,12,'#b85c26',2)+dot(0,-2,11,gold,1.3)+dot(0,-2,7,'#ad4927',1.2,paper)+p('M0-8 4-2 0 4-4-2Z','#ffe871',0))
const pile=(x,y,n=4)=>g(x,y,0,1,many(n,i=>r(-14,-4*i,28,5,gold,2,1.4))+o(0,3-4*n,14,3,gold,1.5))
const card=(x,y,a,s=1,c=purple)=>g(x,y,a,s,r(-18,-27,36,54,parchment,4)+r(-14,-23,28,46,c,2,1.4)+l('M0-17 11 0 0 17-11 0Z',paper,1)+glint(0,0,1.2))
const fan=(x,y,s=1,extra=true)=>g(x,y,0,s,[-42,-21,0,21,42].slice(+!extra).map((a,i)=>card(a*.66,Math.abs(a)/3,a,1,[red,purple,glass,purple,red][i])).join(''))
const feather=(x,y,a,s=1,c=gold)=>g(x,y,a,s,p('M-5 10Q-22-1-18-27L-10-18Q-22-39 3-63Q22-41 15-26L5-16 17-21Q14 2 0 11Z',c)+p('M-3 7Q5-32 3-60Q0-28-14-26L-8-16-16-20Z','#fff7cc88',0)+l('M-4 30Q4-32 3-55',ink,2.4)+l('M2-27 10-35M-1-4-10-14M1-16 9-24',paper,1.6))
const bottle=(x,y,a,s,fill)=>g(x,y,a,s,p('M-10-24H10V-9C36 9 23 32 9 32H-9C-24 32-35 8-10-9Z','#512e61',3)+
 p('M-14-1C-30 20-15 29-8 29H8Q30 25 14-1Q5-6-14-1Z',fill,1.6)+o(0,0,14,3,'#fffada88')+
 r(-12,-27,24,7,steel,2)+r(-8,-36,16,10,wood,1)+r(-13,6,26,15,parchment,3,1.6)+diamond(0,14,red,.46)+l('M-15 1Q-20 8-17 17M-6-17V-11',paper,3))
const blade=(x,y,a,s=1)=>g(x,y,a,s,p('M-9 20V-45L0-66 9-45V20Z',steel,3)+p('M0-62V18L8 16V-44Z','#4571ae',0)+l('M-6-38V10',paper,2)+r(-5,21,10,29,wood,4)+p('M-25 16-21 25H21L25 16 15 20H-15Z')+diamond(0,22,red,.7)+dot(0,52,7,gold,2))
const halo=(x,y,c)=>g(x,y,0,1,fade(.23,many(12,i=>g(0,0,30*i,1,p('M-6-45-12-114 6-84 3-51Z',c,0)))))
const gradient=(id,colors,radial=false)=>{
 const type=radial?'radialGradient':'linearGradient'
 return `<${type} id="ev-${id}"${radial?'':' x2="25%" y2="100%"'}>`+
 colors.split(' ').map((color,i,arr)=>`<stop offset="${i/(arr.length-1)}" stop-color="#${color}"/>`).join('')+`</${type}>`
}
function pigments(act,venue){
 const scene=venue?.hues||[null,['452339 9a4f3a 36192c','6b3140 270f2c'],['2b1933 8b382b 26152b','6d3542 180e25'],['28225f 579ed9 a597f4','5582b1 211c4f']][act]
 const tones={wall:scene[0],floor:scene[1],au:'fff6ac f6b63c b75621 f8c459',ag:'ffffff c7e7fa 62628d a6cfe9',oak:'d78c47 713542 462332',red:'ff8466 e3375a 711a52',plum:'ec94ff 994bef 361b7a',glass:'c3ffff 4bbaf6 5446a5',paper:'fff9cd f8d598 c68249'}
 return Object.entries(tones).map(([id,t])=>gradient(id,t)).join('')+
 gradient('amber','fff9a4ee ff99268c ff562100',true)+gradient('frost','f8ffffee 52ecf994 398fff00',true)+
 gradient('magic','ffb1ffed b64aff90 8a27ff00',true)+gradient('shade','170c2400 170c2408 120a25ab',true)
}
const gothic=(x,y,s=1)=>g(x,y,0,s,
 p('M-30 73V-8Q-29-42 0-57Q31-39 30-8V73Z',glass,5,'#342955')+
 p('M-26 5 0-23 27 5 0 41Z',purple,2,'#48316a')+l('M0-53V70M-28 6H28M-30 43H30M-24-27 24 43M24-27-24 43','#433576',2.4)+diamond(0,5,sky))
function backdrop(act){
 if(act===1)return pair(
 p('M0 0H147Q73 17 70 95V154H0Z','#512438',4)+l('M74 83Q81 20 153 1','#f39052',3)+
 l('M73 109H0M68 76H0M80 48 0 32M108 19 90 0M22 33V0M41 76V43M18 107V74M53 109V142',ink,3.8)+
 p('M80 127V72Q94 31 109 70V127Z','#2e182c')+p('M82 95 92 64 96 87 108 80V107H82Z','#d26536',0)+
 r(22,83,10,55,wood,4)+candle(26,86,.88)+r(10,86,33,7,gold,4))
 if(act===2)return pair(
 r(12,-5,26,142,wood,8,4)+r(6,54,38,10,gold,2)+r(6,93,38,10,gold,2)+
 l('M56 0V61Q56 74 68 74H99V140',ink,21)+l('M56 0V61Q56 74 68 74H99V140','#b45c36',14)+l('M53 0V61Q53 78 68 78H95V140',peach,2.6)+
 cogs(25,33,1.1)+cogs(73,24,.55,23)+
 p('M0 132V121H37V101H56V113L90 97V142Z',ink)+l('M55 92V96M47 87V89M69 118V122M78 114V120',peach,4))
 return pair(gothic(32,62,1.32)+gothic(93,60,.78)+
 p('M48 0H70L64 130H45Z','#31275f')+p('M44 0H52V134H38Z',steel)+
 p('M1 0H176L133 12 106 39 110 15 86 31 60 8 39 21 34 8 17 45Z',steel,1,'#b6f4ff'))
}
function ground(act){
 return r(0,126,360,74,'url(#ev-floor)',0,0)+
 l('M0 127H360M0 142H360M0 172H360M145 126 80 200M84 126 0 159M215 126 280 200M276 126 360 159M180 144V171','#21122d8f',2)+
 l('M0 129H360M0 174H360M148 126 85 200M216 126 283 200',act===3?'#97edff59':'#ffb85d45',1.3)
}
function frame(act,rare,venue){
 const trim=rare?gold:venue?.rim||[null,'#e6a668','#fa954e','#a6ecff'][act]
 const corner=act===1?p('M0 0H40L17 14 0 37Z',wood,2)+p('M4 4H26L11 12 4 25Z',trim,1):
 act===2?p('M0 0H38L33 8H16L11 23 0 29Z',wood)+dot(7,7,5,gold,1)+dot(7,7,2,ink):
 p('M0 0H45L22 7 14 26 11 14 1 41Z',steel,1,'#655580')+p('M0 0 16 4 4 14Z',trim,1)
 const top=pair(corner+diamond(10,10,rare?'#ffda51':trim,.47))+
 (rare?pair(p('M118 2 164 5 178 14 151 7H126Z',gold,1.3))+diamond(180,8,'#fff5b2',.75):'')
 return r(0,0,360,200,'url(#ev-shade)',0,0)+r(3,3,354,194,'none',10,3,trim)+
 r(7,7,346,186,'none',7,1,rare?paper:trim)+top+`<g transform="translate(0 200)scale(1 -1)">${top}</g>`
}
function motes(act){
 const snow=act===3
 return many(2,j=>motion(snow?'snow':'ash',many(16,i=>{
  const x=12+(i*79+113*j)%330,y=12+(i*i*37+j*78)%175
  return i%7?dot(x,y,1+i%3*.35,snow?'#deffffbd':'#ffde84c0'):glint(x,y,.44)
 })))
}
const scenes={
 // Погреба забытых роллов
 wheel:()=>pair(p('M90 164 164 63 178 76 112 164Z',wood)+r(76,160,40,9,gold,3))+
  shadow()+roulette(180,96,0,1.05)+pile(67,154)+pile(88,162,2)+coin(109,155,1,-17)+candle(299,160,1.15),
 coupon:()=>{const scroll=p('M-87-45H72Q52 0 89 49H-71Q-92 23-81 4L-88-9Z',parchment,3)+
  p('M-86-45H71Q84-45 82-28H59Q64-42 51-42H-70V-30H-93Q-100-45-86-45Z',wood)+
  p('M-79 52Q-103 40-94 32H68Q89 33 88 47Q80 66 64 52Z',parchment)+l('M-74 51Q-94 43-82 33M74 54Q61 45 69 36')+
  write(1,-19,'К У П О Н',15,'#80343a')+l('M-62-12H50M-60-8H4M-58 0H-20M-58 6H14M-57 12H-29','#8a4538',2)+
  g(36,18,8,1,p('M-14 3-10 45 0 34 14 43 12 3Z',red)+dot(0,0,21,'#c24f22',2.4)+dot(0,0,15,gold,2,'#73301b')+
  p('M-9 4Q0 15 10-1Q11-13-3-10Q-13-4 0 2L4-4','#da5a25',2,'#9b3418')+glint(14,-12,.74))
  return shadow()+light(178,97,128,100)+g(157,91,-8,1.16,scroll)+l('M118 109Q192 110 242 126T344 141','#653338',1.8)+
   many(6,i=>g(153+33*i,115+6*i,-8+i*12,1,write(0,0,['₽','?','%','!','*','§'][i],13,i>2?paper:ink)+l('M-3 2-5 5-9 2M0 3 3 6 6 5',i>2?paper:ink,1.2)))+coin(67,158,1.3,25)
 },
 chat:()=>{const team=(c,mark)=>p('M45 10H140V108L93 128 45 108Z',c,3)+l('M52 11V104L93 120 132 104V11',paper)+
  write(92,88,mark,49,paper)+many(5,i=>g(35+27*i,139+9*Math.sin(i),i*4-7,1,
   p('M-19 24V11L-26-10-19-14-10 1H12L18-12 26-9 16 24Z',ink)+dot(0,-6,11,ink)+l('M-6-9V-7M4-9V-7',c,3)))
  return team(sky,'1')+g(177,0,0,1,team(wine,'8'))+p('M177 11 145 104 176 98 165 159 213 73 183 80 202 11Z',gold,3)+
   halo(180,85,peach)+shadow(180,173,136)+pile(146,165,5)+pile(203,164)+coin(176,164,1.27)
 },
 banquet:()=>shadow()+g(205,69,21,.75,head('chef'))+
  r(65,111,224,43,red,16)+o(180,109,117,27,parchment,3)+o(180,111,71,21,'#944628',2)+
  p('M110 109Q121 69 180 72Q243 72 250 109Q173 135 110 109Z',gold,3)+
  l('M130 105 165 75M165 112 210 77M195 111 232 89M136 83 165 110M172 77 207 112M211 83 233 105','#b35525',5)+
  pair(g(74,114,27,1.25,p('M-6-51H6V45Q3 59-6 44Z',steel,3)+o(0,-42,15,28,steel,3)+o(-2,-42,10,20,'#66638b')+l('M-6-50V-40',paper,2.4)))+
  pile(281,167)+g(164,150,-15,1,p('M-47 4Q-35-32 19-16Q48-8 39 15Q-34 25-47 4Z',parchment)+l('M-22-9-13 6M-3-14 6 1M15-13 25 3','#ac5e31',4)),
 coins:()=>shadow()+p('M158 148 169 68H191L204 148Z',steel)+
  p('M58 132Q54 189 180 180Q307 188 302 132Z',wood,3)+o(180,134,122,32,steel,3)+o(180,136,112,23,glass,2)+
  p('M115 68Q145 145 95 132Q117 106 108 64L120 56 280 66Q268 112 290 139Q245 125 248 68Z','#74e7ff88',1,sky)+
  p('M99 62Q113 99 180 92Q244 92 261 62Z',steel)+o(180,62,81,18,steel,3)+o(180,61,73,11,glass)+
  l('M180 63Q166 8 133 36M183 65Q188 5 230 37M180 61V21M152 70Q155 130 130 139M211 69Q200 125 230 139',sky,5)+
  many(8,i=>coin(87+i*26,131+Math.sin(i*1.1)*9,.9,i*28))+g(261,92,12,1,r(-21,-27,62,38,parchment)+
   p('M-1-18H16L22-11 16-6V4H0V-6L-7-11Z',steel)+l('M-8 5 26-20',wine,4))+glint(185,124),
 frog:()=>light(180,93,136,91,'magic')+p('M105 149Q102 89 180 88Q255 90 255 149Z',purple,4)+
  p('M114 57C96 109 116 118 177 118S264 103 244 55Z','#79ce62',4)+
  pair(dot(136,63,29,'#67c762',3.3)+dot(138,64,21,'#ffd055',2.7)+o(140,67,9,16,ink)+dot(134,58,5,paper)+
   l('M112 34 139 42',ink,4)+o(134,95,11,4,'#ff968d')+l('M174 81V82',ink,3))+
  p('M168 53 153 15 178 28 199 11 200 44Z',gold,3)+diamond(181,36,red,.66)+
  l('M136 89Q181 120 224 87',ink,3)+p('M147 117 181 126 210 116V144H151Z',parchment)+diamond(180,134,red,.95)+
  r(7,139,346,48,wood,7)+r(3,140,354,12,gold,4)+
  pair(o(126,140,22,10,'#78c955',2.6)+l('M118 135V145M130 135V145',ink,2))+
  light(72,103,67,68,'frost')+bottle(73,107,-8,1.35,mint)+light(292,106,65,58,'frost')+bottle(293,106,8,1.35,'#3994ff')+
  glint(49,83)+glint(308,99)+pile(223,155,3),
 mirrorHall:()=>{const mirror=(x,y,s,a)=>g(x,y,a,s,p('M-65 59V-20Q-65-72 0-72Q65-72 65-20V59Z',gold,4)+
  p('M-56 53V-20Q-56-64 0-64Q56-64 56-20V53Z',glass,3)+
  fan(0,0,.92)+p('M-55-19-14-62H8L-56 6ZM-15 51 55-32V-12L0 51Z','#f1ffff55',0)+diamond(0,-65,red,.6))
  return fade(.67,pair(mirror(52,85,.76,-10)))+mirror(180,89,1.15,0)+shadow()+fan(169,145,1.03,false)+glint(229,53,.85)+glint(114,104)
 },
 gladiator:()=>halo(180,110,peach)+p('M56 123 67 210H293L304 123Z',wood,3)+
  l('M84 135 90 195M128 148 130 195M165 152V195M210 152V195M249 146 245 195M285 133 280 199',ink,4)+
  l('M65 154Q182 197 299 154',steel,12)+o(180,126,126,35,'#60283b',3)+o(180,126,97,26,wood,3,paper)+
  blade(180,90,44,1.32)+blade(180,90,-44,1.32)+glint(181,84,1.7)+
  g(284,75,8,1,l('M-4-60V-23',gold,4)+p('M15-12Q51-30 47-3Q46 18 18 15Z',gold)+r(-23,-23,46,51,wood,7)+
  r(-25,-26,50,9,gold,3)+r(-25,17,50,9,gold,3)+diamond(0,0,sky,.88)+l('M-35-20-47-26M-37-8H-52',paper,3)),
 fortune:()=>halo(180,96,peach)+light(180,95,155,113,'magic')+roulette(180,98,1,1.09)+
  pair(g(66,70,-12,1.04,p('M-30-14H27V13H19L29 26 6 13H-30Z',parchment)+many(3,i=>dot(-15+13*i,0,3.8,ink))))+
  glint(124,48)+glint(243,143),
 barter:()=>shadow()+r(72,57,216,94,wood,10,4)+pair(r(87,70,78,43,parchment,5))+
  write(126,96,'СРОЧНО',13)+write(234,96,'СРОЧНО!',13)+
  many(4,i=>card(116+i*6,151-i*6,-15,.86,glass))+
  many(6,i=>card(218+i*4,153-i*5,12,.87,red))+
  pile(281,165,6)+coin(253,160,.96)+pile(71,158,2)+
  l('M136 41Q174 9 221 40L200 38M220 40 220 23',paper,4),
 brewer:()=>shadow()+r(73,29,212,133,wood,59,3)+
  l('M129 34H229M112 146H245M124 68H257M116 110H258',ink,2.5)+
  pair(r(99,29,18,128,steel,7)+dot(108,96,5,ink)+dot(108,54,4,ink)+
   dot(137,95,17,gold,3)+p('M132 91H143V107H112V118H99V97H132Z',gold,2.5)+l('M127 86H148M138 85V77',gold,5))+
  p('M178 37 151 85H173L161 117 209 66H186L204 37Z',gold,3)+
  l('M105 118V144',sky,5)+l('M255 118V144',mint,5)+bottle(105,149,0,.77,sky)+bottle(255,149,0,.77,mint)+glint(184,75,1.1),
 stewPot:()=>shadow()+pair(g(122,161,-26,1,r(-58,-9,109,17,wood,6)+o(-57,-1,8,8,parchment,2))+
  flame(124,166,1.42)+dot(98,108,14,'none',6,gold))+
  p('M103 88C99 199 261 199 257 88Z','#38375a',4)+o(180,89,80,20,steel,3)+o(180,89,74,14,'#bd5826',2)+
  g(171,59,-18,1,r(-31,-33,62,64,parchment,5)+l('M-19-19H21M-20-5H22M-19 6H14M-18 17H6','#9e5d38',3))+
  p('M107 90Q127 81 149 88T187 87T253 90Q232 106 166 100Z','#ffba25',1.2)+
  l('M224 88 263 28','#e3995f',10)+many(7,i=>dot(134+15*i,81-13*(i%3),2+i%4,gold,1))+diamond(180,133,red,1.15)+glint(159,119),
 trapdoor:()=>p('M75 100 104 24H276L285 100Z',wood,4)+l('M128 32 109 97M161 32 151 97M195 32 195 97M234 32 241 97',ink,3)+
  p('M75 100H286L321 177H23Z',wood,3)+p('M84 106H275L302 169H47Z',night,4)+light(175,153,119,42,'magic')+
  g(161,96,33,1.2,l('M0 0V50M0 40H10M0 50H17',gold,6)+dot(0,-10,11,'none',6,gold))+
  l('M309 95Q252 41 235 96L214 165','#be8053',8)+l('M307 92Q251 38 232 95L211 164','#fee59b',2)+
  pair(o(168,144,6,9,sky))+coin(90,148,.66,33)+coin(266,135,.79,-15),
 exchange:()=>shadow()+r(79,20,202,108,gold,26,4)+r(89,28,182,89,red,21)+
  p('M92 117 50 161 66 181H298L314 161 266 117Z',wood,3)+p('M87 102 53 154H309L272 102Z',red,3)+
  p('M51 152H309V165H50Z',gold)+r(159,148,42,27,gold,3)+dot(180,160,5,ink)+
  pair(l('M167 112Q102 87 130 57Q147 39 177 49',gold,5))+light(180,80,104,75,'magic')+
  diamond(180,89,purple,3.2)+glint(201,73,1.5)+glint(150,47,.86),
 menu:()=>shadow()+g(162,100,-13,1.12,r(-82,-57,164,114,red,8,3)+r(-76,-50,152,100,parchment,4)+
  write(0,-21,'М Е Н Ю',16)+l('M-60-12H60M-50 6H26M36 6H48M-35 33H35','#82462c',3)+
  l('M-58 14 58-1',wine,4)+glint(1,32,1,wine))+
  feather(231,78,46,1.3,purple)+pile(266,158,3)+candle(72,157,1.15),
 // Завод Меха-Барона
 jukebox:()=>shadow()+light(180,88,149,104,'magic')+p('M96 167V93C96-7 264-7 264 93V167Z',wood,4)+
  l('M111 158V91C111 8 249 8 249 91V158',gold,10)+l('M119 154V90C119 20 241 20 241 90V155',sky,3)+
  dot(180,92,42,ink,4)+dot(180,92,36,'none',1.8,'#875879')+dot(180,92,25,'none',1.5,'#875879')+dot(180,92,15,red,2)+dot(180,92,4,paper)+
  r(130,113,100,51,purple,8)+many(6,i=>l(`M${145+i*14} 126V154`,ink,5))+r(147,114,66,21,gold,6)+write(180,129,'ЗАКАЗ',11)+
  g(72,81,-17,1.3,note(sky))+g(290,66,23,1,note('#ff87ea'))+glint(154,58),
 library:()=>pair(many(3,i=>g(56,42+i*41,0,1,r(-17,-18,85,31,night,2)+
  many(6,j=>r(-15+j*13,-15+j%3*3,11,30,[red,glass,gold,purple][(j+i)%4]))+r(-25,13,101,6,wood))))+
  shadow()+g(174,100,-13,1.3,r(-58,-43,116,86,ink,5)+r(-51,-33,102,65,glass,3)+
  pairHoles()+blade(-7,-3,-43,.67)+blade(7,-3,43,.67)+glint(1,8))+candle(96,160,1)+glint(219,61),
 dealer:()=>light(180,85,153,95,'magic')+p('M77 160Q80 80 180 87Q280 80 283 160Z',purple,4)+
  g(180,76,-4,1.24,head('blind'))+r(8,145,344,52,wood)+pair(card(92,151,-27,.89)+card(136,150,-11,.92,red))+
  card(180,149,0,.98,glass)+glint(189,133),
 blacksmith:()=>light(123,97,128,105)+
  p('M60 116V71L32 32 91 44Q125 17 157 45L196 26 181 69V117Z',wood,4)+
  pairEyes(121,64,1.4,'#ffec6d')+p('M74 95 92 69H155L175 95 144 128H96Z',ink)+
  p('M80 86 100 104 104 81 140 83 145 103 151 85Z',parchment)+flame(126,148,1.65)+flame(160,139,1.33)+
  anvil(206,133,1)+hammer(239,71,-47,1.17)+coin(206,98,1.26)+glint(215,92,1.5)+pile(86,160,4),
 quill:()=>shadow()+g(146,115,-14,1.2,r(-72,-36,144,74,parchment,4)+
  many(4,i=>l(`M-52 ${i*13-23}h${64+i*6}`,'#8a5547',2.6))+l('M-54-4 36-16M-53-15 33-4',wine,3))+
  light(175,96,98,79,'frost')+feather(204,73,46,1.3,glass)+
  g(260,131,8,1,p('M-13-24H13V-9L28 1V29H-28V1L-13-9Z',purple,3)+r(-19,-25,38,10,gold)+diamond(0,12,sky))+
  snowflake(137,122,.8)+snowflake(118,135,.4)+glint(197,74),
 auction:()=>shadow()+p('M80 135H280L254 149H104Z',gold)+r(122,146,116,21,wood,4)+
  dot(181,42,13,gold,2)+p('M86 124Q98 48 180 46Q262 48 274 124Z',steel,4)+
  p('M119 113Q131 71 163 66Q148 97 155 113Z',paper,0)+r(79,121,202,15,steel,4)+
  g(283,108,15,1,r(-5,0,10,89,wood)+dot(0,0,31,gold,3)+dot(0,0,25,ink,2)+write(0,10,'7',30,paper))+
  hammer(74,114,51,.9)+glint(125,68)+glint(243,95,.7),
 transmute:()=>shadow()+r(90,34,168,123,wood,16,4)+r(103,46,142,99,ink,6)+
  pair(r(121,57,51,9,gold,3)+card(146,45,0,.7,parchment))+
  cogs(128,97,.58)+cogs(220,97,.58,21)+g(174,93,0,.83,cogs(0,0)+diamond(0,0,mint))+
  r(133,128,92,14,gold,5)+r(140,132,78,6,night,1,0)+
  light(180,149,114,52,'frost')+card(180,154,90,.98,glass)+glint(210,144)+
  l('M255 104 281 104 290 62',steel,7)+dot(290,58,14,red,3),
 forgeFire:()=>r(95,0,170,134,'#392640',0,4)+
  many(7,i=>g(180,100,i*30-90,1,p('M-23-80H23L14-49H-14Z',steel)))+
  p('M124 137V97C124 40 236 40 236 96V137Z',night,4)+
  pairEyes(180,34,1.2,sky)+p('M169 22 161 46H201L185 22Z',steel,3)+
  light(180,112,149,113,'frost')+flame(150,133,1.46,true)+flame(212,119,1.78,true)+flame(174,115,2.1,true)+
  card(153,84,-24,.64,red)+anvil(181,142,.84)+diamond(180,115,mint)+glint(211,57),
 blackMarket:()=>pair(p('M0 0H142Q131 53 73 83L118 189H0Z',red,3)+l('M69 4Q68 54 46 79M113 9Q99 45 67 72M68 103 91 183','#7e1647',6)+r(23,78,59,12,gold,4))+
  p('M91 141Q105 25 180 18Q248 28 265 141Z','#402467',4)+p('M126 93Q131 53 180 42Q226 53 236 93Z',night)+pairEyes(180,65,1,peach)+
  l('M99 81Q176 158 250 81',gold,6)+many(5,i=>g(103+i*37,107+39*Math.sin(i*.78),i*12-18,1,
   diamond(0,0,[sky,mint,red,purple,gold][i],1.4)+r(3,10,22,12,parchment,1)+l('M5 18 23 14',wine,2)))+glint(164,132),
 contract:()=>shadow()+g(157,93,-10,1,r(-75,-62,148,129,parchment,6,3)+r(-69,-56,136,117,'none',4,1.4,'#8e483d')+
  write(-3,-34,'ДОГОВОР',16)+many(5,i=>l(`M-53 ${i*9-19}h${78+i%2*22}`,'#774134',2.2))+l('M-55 44H12','#75424c',2.4)+
  dot(37,34,23,red,2)+pairEyes(37,28,.46,ink)+l('M27 37Q37 51 49 36',ink,2.7))+
  g(250,79,31,1,blade(0,0,180,1.35))+p('M224 136Q246 166 221 166Q208 164 224 136Z',red)+glint(224,156,.55),
 salvage:()=>pair(r(75,0,23,151,steel,5)+cogs(92,80,.79))+
  r(153,-8,54,90,steel,7)+r(128,15,104,13,gold,5)+r(106,57,148,40,wood,8)+
  many(6,i=>g(182,140-8*i,5*Math.sin(i*3.5),1,r(-68,-7,144,15,i%2?parchment:wood,4)))+
  r(88,144,188,23,steel,4)+light(209,123,83,52)+
  p('M172 117Q202 112 239 122L300 112 281 132 241 137 208 127 172 130Z')+glint(253,120,1.28)+
  card(88,150,50,.72)+card(281,153,-63,.7,red),
 drone:()=>shadow(147,167,80)+light(155,84,108,74,'frost')+
  g(149,90,-9,1,l('M-59 3H62M-55 6V-32M55 6V-32',steel,9)+
   r(-88,-34,64,9,gold,5)+r(25,-34,64,9,gold,5)+r(-44,-27,88,69,gold,23,3)+
   r(-36,-16,72,37,ink,14)+o(-16,1,5,9,sky)+o(15,1,5,9,sky)+r(-17,25,34,11,ink,2)+r(-14,28,5,5,wine,1,0)+
   l('M-37 33-49 61M37 33 49 61',steel,7)+l('M0-29V-44',gold,5)+dot(0,-48,8,red,2.5))+
  l('M192 97Q226 106 255 83C174 30 242 11 253 46C273 6 327 40 255 83',wine,6)+
  l('M192 97Q226 106 255 83C174 30 242 11 253 46C273 6 327 40 255 83',paper,1.5)+glint(262,36),
 press:()=>shadow()+r(69,25,146,141,wood,9,3)+r(84,39,116,117,night,4)+
  r(76,50,128,18,steel,8)+cogs(86,61,.64)+r(82,121,122,23,steel,8)+cogs(203,128,.87)+
  p('M92 68H182Q140 113 184 117H92Q58 95 92 68Z',parchment)+l('M104 79 92 98H149M111 105H156','#b77952',4)+
  g(288,119,-27,1,l('M0 0V100','#d4824e',7)+o(0,-2,41,20,'#88faff55',5,paper)+l('M-26-10 4 15M-3-18 25 10M29-13 12 13M0-16-18 11',paper,1.6))+
  card(197,84,-27,.72)+card(233,47,19,.58,glass)+card(288,73,53,.77,red),
 magnet:()=>r(0,13,360,16,steel,4)+
  p('M114 25H152V82A28 28 0 0 0 208 82V25H246V82A66 66 0 0 1 114 82Z',red,4)+
  pair(r(113,28,39,25,steel)+l('M108 68 90 84 99 91 80 111M126 149 108 161',sky,3)+cogs(76,50,.56))+
  hammer(72,137,123,.86)+blade(276,99,148,1.13)+g(177,52,17,.47,cogs(0,0))+light(180,84,43,33,'frost')+glint(172,77),
 quartz:()=>shadow()+halo(180,81,sky)+
  p('M106 165 158 29H202L254 165Z',wood,4)+p('M124 152 165 36H195L236 152Z',ink,3)+r(95,151,170,20,gold,4)+
  many(7,i=>l(`M${164-i*4} ${56+i*14}h${i%2?8:16}`,peach,2.2))+
  l('M31 119H63L74 96 87 133 99 112H156M215 112H248L268 80 281 132 292 108H329',wine,4)+
  g(180,139,27,1,l('M0 0V-124',gold,8)+diamond(0,-96,sky,1.86)+dot(0,0,9,gold,3))+
  light(224,51,57,68,'frost')+glint(232,37),
 // Цитадель зимнего покрова
 altar:()=>p('M65 117H295L277 170H80Z',steel,3)+
  p('M56 133 74 105H288L304 133Z',glass,3)+r(56,133,248,14,steel,4)+
  p('M93 114 155 115 148 105H213L207 115 262 114 195 130V149L236 185H122L166 149V130Z','#25142bcb',0)+
  g(108,96,-4,.79,chalice(sky))+g(252,96,4,.79,chalice(mint))+g(180,77,0,1.08,chalice(red))+
  light(180,47,80,54)+glint(180,44,1.6)+glint(109,74)+glint(250,73),
 portal:()=>shadow()+light(178,86,158,121,'magic')+halo(180,87,sky)+
  p('M173 14 226 39 218 51 254 52 235 85 275 119 248 118 260 155 208 146 179 174 145 146 87 160 109 119 83 105 127 79 101 61 138 61 127 22 161 39Z',purple,4,sky)+
  p('M174 25 207 55 241 58 220 92 250 140 194 129 179 154 153 126 109 141 141 98 123 71 163 66 148 44Z',night,2,paper)+
  l('M224 59Q199 34 184 60V74',peach,4)+
  light(183,91,79,79)+g(180,96,9,.94,dot(0,-29,13,'none',4,ink)+p('M-25-20H25L19 28H-19Z',gold,3)+
   r(-16,-17,32,41,'#fff8b6',2)+flame(0,20,.85)+p('M-27-20-9-33H9L27-20ZM-21 25H21L25 33H-25Z',wood))+
  glint(93,92)+glint(222,50)+glint(268,129),
 ice:()=>shadow()+p('M67 158 109 71 127 80 165 17 229 30 242 95 264 60 308 158Z',glass,3)+
  g(170,110,-12,1.12,r(-58,-30,116,66,wood,12,3)+r(-57,-6,114,10,gold)+r(-57,-31,17,68,gold)+
  r(40,-31,17,68,gold)+r(-11,-9,24,24,gold,5)+dot(1,2,5,ink))+
  p('M68 158 110 72 147 91 164 18 201 29 186 78 235 57 210 119 260 89 304 158Z','#77deffe0',2,paper)+
  p('M80 153 139 123 181 33 168 120 207 102 199 128 264 96 233 153Z','#ffeafb99',0)+
  l('M100 121 150 102 170 130 193 141M194 92 166 130',paper,2)+glint(225,67,1.8)+glint(98,96),
 sub:()=>p('M48 143 84 68 179 38 264 71 309 143Z',purple,3)+
  p('M148 146 180 49 213 146Z',night,3)+p('M154 131H207L282 200H52Z',purple,3)+
  pair(l('M71 196 155 134M62 145Q107 129 124 69M98 143 129 131','#ffbf6a',4))+
  p('M47 75Q119 54 180 17Q241 54 313 75Q246 89 180 71Q108 89 47 75Z',red,3)+
  r(85,55,190,31,parchment,4)+write(180,75,'БЕЗ ПРОДЛЕНИЯ',15)+pair(feather(80,61,-33,.68))+
  candle(124,137,.93)+candle(237,138,.92)+glint(194,157,.9),
 moon:()=>r(8,8,344,135,'#17153a',0,0)+dot(252,63,37,paper)+dot(264,56,35,'#201e4a')+
  p('M0 85 25 63 72 95 109 52 160 88 194 65 240 122 281 90 329 124 367 82V159H0Z','#483e80')+
  pair(p('M0 142 44 87 57 118 91 90 108 148Z','#26214e'))+
  g(218,128,0,.84,tavern())+g(154,133,0,.42,tavern())+
  g(102,79,-8,1,dot(0,0,59,wood,4)+dot(0,0,53,gold,3)+dot(0,0,46,night,2)+
   many(12,i=>g(0,0,i*30,1,l('M0-42V-34',paper,3)))+l('M0 0-3-39M-26 10 0 0',gold,6)+dot(0,0,7,gold,2))+
  candle(60,162,1.2)+glint(210,46)+glint(291,106),
 cake:()=>p('M182 153Q253 114 232 69Q225 29 258 26Q286 17 302 64Q329 118 282 158Z',night,4,'#a27efc')+
  p('M293 152Q322 98 203 77Q214 112 273 121L267 160Z',night)+
  l('M215 61Q195 47 179 53T153 42M224 70Q200 61 176 66',paper,2.4)+
  shadow()+o(150,145,100,26,steel,3)+r(75,92,150,54,red,16,3)+l('M78 132Q148 146 224 131',paper,7)+
  p('M75 100C61 74 228 65 225 100V118Q211 136 193 109Q184 133 159 113Q144 145 122 110Q105 126 97 107Q74 130 75 100Z',parchment)+
  candle(127,90,.93)+r(161,60,13,35,purple,4)+l('M168 60Q155 46 171 36Q179 32 169 23',paper,2.5)+glint(108,107),
 puppet:()=>r(53,21,254,134,night)+pair(p('M15 0H147Q136 69 67 86Q105 98 111 164H20Z',red,3)+
  l('M82 15 57 67M116 25 76 72M74 105 90 155','#7e1348',5)+r(32,78,40,11,gold,2))+
  r(10,151,341,32,wood,5)+many(2,i=>g(125+i*104,86,i?8:-6,1,
   l('M-30-85V31M30-85V16M0-95V-25','#eadbfc',1.5)+
   l('M-13 18-34 29M8 26 31 16M-12 30-19 59M14 30 12 60',peach,8)+
   p('M-14 8H14L21 48H-21Z',i?glass:purple)+dot(0,-6,24,parchment,3)+
   dot(-10,-8,4,ink)+dot(10,-8,4,ink)+l('M-9 0Q0 11 9 0',ink,2.5)+
   p('M-25-19-19-47 4-37 18-45 24-19Z',i?gold:red)+diamond(0,32,gold,.75))),
 cathedral:()=>gothic(180,77,1.28)+
  pair(gothic(91,89,.85)+r(120,1,16,154,steel,4)+r(113,131,28,21,glass,2))+
  p('M140 112H220L279 196H80Z','#fff2bc75',0)+
  p('M160 114H200L257 179 199 171 174 192 147 171 92 184Z','#21153ecc',0)+
  halo(180,76,peach)+light(180,74,89,80)+
  p('M152 95 137 52 164 66 180 37 198 66 222 52 207 95Z',gold,3)+r(150,91,60,11,gold,4)+
  diamond(180,76,red,1.03)+glint(155,62)+glint(209,85),
 obelisk:()=>shadow()+r(90,148,180,23,glass,6)+p('M129 147 143 45 180 15 218 45 231 147Z',glass,3)+
  p('M142 49H218L224 144H138Z',night)+p('M143 45 180 15 163 49 154 143H138Z','#c7ffff80',1.3,sky)+
  many(4,i=>write(182,71+i*21,'0'+(1236+i),18,i===2?'#ff8b7b':wine))+
  p('M167 52H193L166 115ZM202 80 183 142H198Z','#ffeaff29',0)+
  l('M202 40 195 60 204 91 186 111 197 141M195 60 177 63M204 91 224 102',sky,1.4)+
  snowflake(89,106,.87)+glint(224,131),
 echo:()=>many(4,i=>g(202+i*18,133-i*4,0,1.16-i*.21,p('M-104 23V-61Q0-157 105-61V23Z',i===3?night:glass,4,'#312052')+
   p('M-103-45-83-19-71-75-49-69-27-93-20-65 3-96 48-86 94-54 101-26 104-61Q0-158-103-61Z',steel,1)))+
  g(75,106,7,.89,hood('#78deff'))+
  many(3,i=>g(134+i*34,99,0,1-i*.16,l('M0-31Q34-4 0 32',sky,7)+l('M0-31Q34-4 0 32',paper,2.5)))+
  g(250,110,7,.58,hood(paper))+glint(201,42),
 snowglobe:()=>shadow()+light(180,92,147,118,'frost')+dot(180,90,73,glass,3)+dot(180,88,68,'#292250')+
  o(180,128,54,14,steel)+g(181,104,0,1,tavern())+
  motion('rise',many(22,i=>dot(132+(i*43)%96,55+(i*37)%77,1+i%3*.45,paper)))+
  p('M114 81Q124 35 169 25Q139 49 132 95Z','#edffff93',0)+
  l('M218 37Q250 58 242 106',sky,4)+l('M130 67Q135 49 152 39',paper,4)+
  p('M130 143H230L252 174H108Z',wood,3)+r(120,143,120,11,gold,5)+diamond(180,160,sky,.88)+glint(134,49,1.35),
 duet:()=>pair(g(91,94,0,.93,hood(sky)))+l('M180 11 168 53 187 93 164 138 183 182',sky,4)+
  o(180,150,138,27,wood,4)+fan(114,136,.75,false)+fan(245,136,.75)+
  g(181,70,12,1.23,p('M0-27 9-9 29-8 13 6 18 26 0 15-18 26-13 6-29-8-9-9Z',gold,3)+glint(3,-9))+
  glint(154,49),
 pawn:()=>shadow()+r(171,43,18,119,wood,4)+r(121,149,118,18,gold,6)+
  g(180,60,-11,1,l('M-106 0H106',gold,9)+dot(0,0,19,gold,3)+diamond(0,0,red,.87))+
  pairSides()+glint(198,46),
 compass:()=>shadow()+dot(167,45,33,'none',10,'#ca7835')+dot(167,102,76,gold,3)+dot(167,102,66,ink,3)+
  many(24,i=>g(167,102,15*i,1,l('M0-61V-54',i%3?sky:paper,i%3?1.5:3)))+
  [210,180,148,60].map((a,i)=>g(167,102,a,1,p('M0-60 12-10 0 20-12-10Z',i===3?red:steel,2)+p('M0-60 0 20 12-10Z','#460d496e',0))).join('')+
  dot(167,102,12,gold,2)+diamond(167,102,sky,.6)+
  l('M247 58 292 31 281 51M291 31 276 28',paper,3)+glint(242,64),
 firebird:()=>r(58,10,244,126,red,0,0)+dot(204,93,64,parchment)+halo(204,83,paper)+
  p('M60 106 86 82 110 105 146 84 205 138 263 77 310 109V142H52Z','#744585',1.8)+
  pair(r(37,0,29,146,steel,4)+r(29,133,55,24,glass,4))+r(5,142,350,28,steel,5)+
  p('M151 94Q104 95 76 32L110 48 101 24Q141 42 160 75Q176 54 185 50Q194 39 201 49L218 55 197 61Q197 94 174 104Q161 120 81 140L124 117 85 117Z',gold,3)+
  p('M152 94Q116 43 112 40Q122 80 143 85L106 73Q130 100 152 94Z',red,0)+dot(193,52,3,ink)+
  light(222,128,92,52)+feather(228,132,70,1.08)+glint(193,143)+glint(263,108,1.18)+glint(289,125,.78)
}

// Реквизит рисуется тем же набором линий, что и окружение.
function roulette(x,y,chat,s){
 const palette=chat?[red,glass,wood,purple]:[wood,red,purple]
 return g(x,y,0,s,dot(0,0,72,gold,3)+
  many(12,i=>g(0,0,30*i,1,
   p('M0 0-16-59Q0-64 16-59Z',palette[i%palette.length],1.6)+
   (chat?dot(0,-47,6,parchment,1.3)+p('M-3-43-4-38 2-43Z',paper,0):
    write(0,-43,['GG','BG','1','EZ','★','HS'][i%6],9,paper))+dot(0,-67,2.4,paper)))+
  dot(0,0,24,gold,3)+dot(0,0,17,night,1.6)+diamond(0,0,chat?sky:red,.82)+
  p('M-13-77H13L0-47Z',red,2,paper))
}
function head(kind){
 return p('M-46 5Q-55 54 0 57Q45 57 43 0Z',steel,3)+
  dot(0,0,38,'#f1a675',3)+(kind==='blind'?p('M-44-17H45L43 5H-42Z',ink)+
  l('M-39-15 33 1M-30-13 12 1','#64365e',3)+
  p('M-42-13Q-53-48 1-49Q48-51 44-12Z',purple,3)+
  p('M-41 28Q-18 17 0 15Q17 12 42 27Q25 37 0 21Q-16 42-41 28Z',parchment,2):
  p('M-35-23C-66-45-37-64-21-56Q7-84 23-58Q67-63 39-29L30-16H-32Z',parchment,3)+
  l('M-23-4Q-16 3-10-4M7-5Q16 4 22-4',ink,4)+o(1,21,6,11,ink))+
  o(0,9,10,7,peach,1.7)
}
function anvil(x,y,s){
 return g(x,y,0,s,p('M-82-32H72V-14Q31-14 30 4L43 24H-34L-19 6-37-11Q-65-11-82-32Z',steel,3)+
  r(-43,-35,118,15,steel,4)+r(-43,23,98,13,wood,3)+l('M-34-31H59',paper,3))
}
const hammer=(x,y,a,s)=>g(x,y,a,s,r(-6,-18,12,83,wood,5)+r(-29,-18,58,27,steel,6)+r(-10,-19,20,30,gold,3)+l('M-24-11H-17',paper,2.6))
const note=c=>p('M-11 0V-26L16-33V1H11V-21L-6-16V8H-11Z',c,1.5)+o(-15,6,9,7,c,1.4)+o(8,3,9,7,c,1.4)
const pairHoles=()=>many(8,i=>r(-51+i*13,-40,8,4,parchment,1,0)+r(-51+i*13,36,8,4,parchment,1,0))
const pairEyes=(x,y,s,c)=>g(x,y,0,s,p('M-28-8-7-2Q-22 12-28-8ZM28-8 7-2Q22 12 28-8Z',c,0))
const snowflake=(x,y,s)=>g(x,y,0,s,many(6,i=>g(0,0,i*60,1,l('M0 0V-19M-6-16 0-10 6-16',paper,2))))
const chalice=c=>p('M-29-24H29Q27-4 5 5V18L24 25H-24L-5 18V5Q-26 0-29-24Z',gold,3)+
 o(0,-23,29,6,gold,2)+o(0,-23,23,4,c,1.3)+diamond(0,-10,c,.73)+glint(-15,-21,.79)
const tavern=()=>r(-42,-19,83,47,wood,2)+r(16,-51,13,30,wood,1)+p('M-52-14-2-58 52-14Z',red,3)+
 l('M-49-16-3-60 50-16',paper,6)+dot(0,-30,8,gold,2)+
 r(-9,-7,18,35,gold,5)+r(-36,-9,20,23,gold)+r(16,-9,20,23,gold)+
 l('M-34 2H-17M-26-8V13M16 2H35M26-8V13',wood,2)+light(1,2,61,51)
const hood=c=>p('M-56 44Q-43 30-42-8Q-45-53 0-74Q43-59 46-9Q45 34 71 52Z',purple,3)+
 p('M-30-5Q-31-31 6-47Q35-24 34-1L22 20H-15Z',night,4)+pairEyes(3,-11,.82,c)+diamond(0,34,c,.86)
function pairSides(){
 return [0,1].map(i=>g(91+178*i,77-34*i,0,1,
  l('M-45 54 0 0 45 54',paper,2)+
  (i?pile(-17,41,4)+pile(12,48,7)+coin(-9,43,1.13):fan(0,34,.64))+
  p('M-49 53Q0 102 49 53Z',gold,3)+l('M-48 53H48',paper,2.8))).join('')
}

// Встречи у дальних дверей погреба.
const reflect=body=>body+'<g transform="scale(-1 1)">'+body+'</g>'
const paws=c=>p('M-16 9Q-19 0-5-7Q0-11 5-7Q21 3 16 11Q12 16 0 12Q-14 17-16 9Z',c,1.8)+
 reflect(o(6,-16,5,7,c,1.8)+o(17,-9,4,6,c,1.8))
const hourglass=r(-16,-23,32,5,gold)+r(-16,18,32,5,gold)+
 p('M-11-18Q-12-5-2 0Q-12 8-11 18H11Q12 7 2 0Q12-7 11-18Z',glass)+
 p('M-7-10H7L0 0ZM0 8 9 16H-9Z',paper,0)+l('M0 0V10',paper,1.3)
const stein=p('M9-9Q29-15 24 6Q22 15 9 15V8Q20 5 17-4H9Z',gold)+r(-16,-12,30,31,wood,5)+
 r(-18,10,34,8,gold,2)+p('M-17 1Q-25-10-15-13Q-9-24 0-18Q14-23 17-10Q23-2 10-2Q4-8 1 0Q0 8-7 4L-9-5Z',parchment)
const sprout=p('M-13 13C-23-8-8-22 20-21Q14 15-13 13Z','#77de65')+l('M-19 20 9-10M-4 3V-8M-5 4H6','#16402b',2.2)
const guildMarks=[stein,hourglass,sprout,cogs(0,0,.65),paws(mint)]
const chime=(x,y,a)=>g(x,y,a,.98,
 dot(0,-39,12,gold,2.4)+dot(0,-39,6,ink)+p('M-43 26Q-28 17-30-9Q-28-39 1-37Q30-37 30-7Q28 12 43 26Z',gold,3)+
 l('M-26 7Q0 2 26 7M-19-7Q-19-21-9-23',paper,3.8)+diamond(0,-12,red,.7)+
 o(0,27,45,13,wood,4,'#ffc251')+dot(0,31,10,gold,2.6)+glint(-5,28,.53))
const royal=p('M-32-18-14-6 0-27 14-6 32-18 25 14H-25Z',gold,2.6)+r(-27,6,54,10,gold,2)+diamond(0,-3,red,.94)
Object.assign(scenes,{
 guildSign:()=>shadow(180,164,132)+l('M62 36 180 13 300 36',ink,6)+dot(180,14,7,steel,2)+r(42,32,276,12,wood,4,3)+
   many(5,i=>{const x=64+58*i,y=90+[9,-2,-12,1,7][i]
    const straps='M'+(x-12)+' 42v'+(y-70)+'M'+(x+12)+' 42v'+(y-70)
    return l(straps,ink,5)+l(straps,gold,2)+g(x,y,[-8,3,0,-6,9][i],1,
    p('M-27-32-18-42H18L27-32V29L0 47-27 29Z',wood,3)+
    p('M-22-29-15-35H15L22-29V26L0 39-22 26Z',night,1.6,'#ffd484')+
    g(0,0,0,.91,guildMarks[i])+dot(0,29,3,gold)+dot(0,-28,3,gold))})+hammer(215,152,80,.92)+
   pair(coin(47,39,.63)+candle(40,162,.84))+glint(192,45,.8),
 cheeseVault:()=>shadow()+pile(91,161,4)+pile(290,159,9)+o(196,149,101,21,gold,3)+
   p('M112 92Q165 65 270 89V139Q202 174 112 139Z','#ff9e28',3)+
   o(191,88,79,28,'#ffe974',3)+p('M215 79 269 79 252 99 211 113V144L185 130V96Z','#ee902b',2)+
   [[135,123],[150,87],[165,133],[243,119],[234,97],[174,94]].map(([x,y],i)=>o(x,y,7+i%2*4,5+i%2*2,'#ce5825',1,'#ffec70')).join('')+
   g(184,52,-7,1.33,royal)+glint(218,29,1.3)+l('M74 152Q19 178 31 139Q35 127 43 133','#f79a99',4)+
   g(80,137,0,1,o(0,2,20,25,red,2.7)+reflect(dot(17,-28,13,steel,2)+dot(17,-28,8,'#ff9997'))+
    p('M-20-15Q0-46 23-19L31-9Q-12 11-20-15Z',steel,2)+dot(31,-9,5,ink)+dot(7,-17,4,ink)+dot(6,-18,1.3,paper)+l('M10-9 24-16M10-8H24',ink,1.3)+
    r(22,-54,5,84,wood,2)+p('M24-74 32-56 24-48 16-56Z',steel)+dot(24,7,7,parchment,2))+
   coin(136,161,1.17)+coin(272,156,.95),
 batPost:()=>shadow(176,167,72)+light(180,88,127,81,'magic')+
   l('M210 0Q207 22 230 22T244 5M206 14Q270 18 204 123',paper,2)+g(180,80,-7,1,reflect(p('M23-10Q63-63 146-24Q119-4 131 15Q94 1 87 32Q58 13 32 41Z',purple,3.5)+
   l('M87 31Q79-8 69-22Q110-28 131 15M69-22 32-3','#512356',3))+
   p('M-29 17Q-39 1-43-48L-15-28Q0-35 15-28L42-48Q38-8 31 16Q-2 43-29 17Z','#68457f',3)+
   reflect(p('M24-18 36-36 32-11Z','#ff9ca8',1)+dot(15,-3,10,gold,2)+o(15,-2,4,8,ink)+dot(13,-6,3,paper))+
   p('M-11 10 0 24 11 10Z',paper)+
   g(0,50,5,1,r(-58,-26,116,54,parchment,4,3)+l('M-56-23 0 12 56-23M-56 25-16 1M56 25 16 1','#af6241',2)+
   l('M0-26V26M-58 2H58','#79452f',5)+l('M0-26V26M-58 2H58',peach,2)+dot(0,3,14,red,2)+write(0,7,'HS',12,paper)+
   reflect(o(31,-24,8,6,ink)+l('M28-21V-17M33-21V-17',paper,2))))+glint(88,53)+glint(255,132),
 sap:()=>shadow()+p('M114 3H249L234 38Q265 70 245 116L211 93 178 66 137 111 121 88 143 41Z',wood,3)+
   pair(p('M114 15Q134 64 91 72Q43 89 53 153L77 121 69 167 88 138 104 96Q184 91 173 22Z',wood,3)+
    l('M144 32Q152 70 113 78T74 114M95 99 82 130',gold,3.2)+g(102,95,16,.72,sprout))+
   light(180,84,88,86)+g(180,84,0,1,p('M0-22Q-27 12 0 16Q25 12 0-22Z',gold,1.8,'#ba611f')+glint(-3,6,.86))+
   g(180,141,0,1,p('M-11-30H11V-19Q49 13 19 26H-19Q-49 14-11-19Z','#693753',3)+
    p('M-25 3Q0-6 25 3Q35 13 15 22H-15Q-35 13-25 3Z',gold,0)+r(-15,-32,30,8,gold,3)+l('M-21-3-25 8',paper,3))+
   motion('rise',many(9,i=>dot(125+i*14,94+(i*29)%65,1.8,paper))),
 chalk:()=>shadow()+g(149,88,-4,1,r(-96,-62,192,132,wood,5,4)+r(-87,-54,174,113,'#15323d',4)+
   write(-34,-26,'МЕНЮ',18,paper)+l('M-75-18H0M-71 21H-39M-68 30H-12M-68 42H-24',paper,2.2)+
   g(-60,2,0,.59,stein)+write(-19,9,'УЖИН',12,peach)+r(-76,54,31,6,paper))+
   light(216,103,103,91,'frost')+g(219,95,10,1,
    p('M-20 1-34 60-10 45-6 21 3 32 21 31 30 55 58 54 38 38 28 15 8-4Z','#203446',3,paper)+
    p('M-32-11-20-25H17L41-8 32 28-2 36-25 20Z','#2e4862',3,paper)+
    p('M-22-42Q0-73 26-45L24-14 1-5-22-16Z','#18253c',3,paper)+
    l('M-20-33H24M-9-28V-19M0-28V-16M9-28V-20M17-28V-24M-8 4 21-1M1 13 16 11',paper,3)+
    p('M-55-8-30-15-9-8-12 21-31 34-51 18Z','#163342',3,paper)+glint(-31,5,1.5)+
    l('M30-5 61-16',paper,8)+blade(60,-21,10,.88))+glint(171,152)+glint(289,56),
 cellarBells:()=>shadow(180,160,103)+g(180,47,-8,1,
   p('M0 2C-40-58-54 25 0 5C42 37 65-42 0 2Z',red,2.6)+
   p('M-5 4Q-35-10-64 4L-61 16Q-30-1-2 14Q23 3 64 19L67 7Q32-4-5 4Z',red,2.3)+dot(0,6,10,red,2))+
   chime(124,105,19)+chime(236,101,-22)+
   pair(l('M62 88Q46 108 57 125M51 83Q33 105 41 117',paper,3.2)+glint(96,83,.93))+
   g(182,140,11,.74,note(gold)),
 caskRace:()=>many(3,k=>g(0,128+k*18,0,1,p('M0 0Q25-20 50 0T100 0T150 0T200 0T250 0T300 0T360 0V42H0Z',glass,2,sky)))+
   p('M266 45H278V175H266Z',wood,2)+p('M267 49Q310 64 342 45L331 66 344 86Q297 94 267 80Z',red)+
   many(6,i=>r(271+i*10,54+i%2*11,10,11,paper,0,0))+
   g(171,120,-10,1,r(-8,-88,10,92,wood,3)+p('M1-84Q56-75 61-25L1-13Z',parchment,3)+
    g(24,-46,6,.69,stein)+p('M-13-83-58-73-39-69-54-56-11-62Z',red)+
    p('M-90-12H97Q75 52 6 50Q-63 51-90-12Z',wood,3)+r(-92,-15,192,12,gold,3)+
    reflect(p('M44-2 57-3 44 38 28 45Z',steel)+dot(49,4,3,ink))+diamond(0,16,gold,1.12))+
   p('M30 154Q47 141 98 151L76 136Q111 135 134 156Q207 173 253 114L249 139 286 126Q223 186 122 173L104 181Z',sky,2)+
   l('M107 154Q165 181 222 150M47 132 95 126M39 116H67',paper,4)+glint(247,139)
})


// Мастерские, склады и погрузочная линия.
const pipe=d=>l(d,ink,15)+l(d,'#b46437',10)+l(d,peach,2)
const key=(x,y,a,s)=>g(x,y,a,s,
 p('M-3-7H4V29H16V36H11V42H4V49H-3Z',gold)+dot(0,-11,13,gold,2.4)+dot(0,-11,6,night,1.3))
const ironWheel=(x,y,s=1)=>g(x,y,0,s,dot(0,0,17,steel,2.7)+dot(0,0,12,ink,2)+dot(0,0,7,gold,2))
const glove=r(-17,11,34,27,red,4)+r(-18,20,36,8,parchment,3)+
 p('M-25 8C-42-32 19-44 24-19Q28-13 25-2Q42 1 32 14L18 21H-11Z',red,3)+
 l('M-18-14Q-11-25 8-24',paper,3)+l('M25-2Q7-6 7 9M-21 7 7 9',ink,2.4)
const theatre=(c,smile)=>p('M-45-32Q0-17 45-32Q47 27 0 49Q-48 24-45-32Z',c,3)+
 l('M-36-23Q-27-19-15-19M-37-15-36-9',paper,3)+
 (smile?l('M-29 1Q-19-14-10 1M9 1Q19-14 29 1',ink,5)+p('M-24 8Q0 17 24 8Q0 55-24 8Z',ink):
   l('M-29-6Q-18 6-10-9M9-9Q19 6 29-6M-16 24Q0 5 16 24',ink,5)+p('M21 0Q35 16 22 17Q12 17 21 0Z',sky,1.4))
Object.assign(scenes,{
 spareHeart:()=>shadow()+pair(pipe('M70 154V112Q70 98 88 98H111M81 24V52Q81 64 115 64')+
   r(55,147,30,13,steel,3)+r(69,13,24,13,gold,3))+
   light(180,95,119,107,'magic')+p('M109 129Q124 113 180 142Q244 111 258 145L250 174Q179 161 103 172Z',purple,3)+
   g(214,35,17,1,r(-5,0,10,38,gold,2)+reflect(dot(12,0,13,gold,2.4)+dot(12,0,6,ink)))+
   p('M180 63C125 3 55 74 180 170C298 81 240 7 180 63Z',red,4)+
   p('M180 63C239 8 295 82 180 170L160 134 194 114 163 88Z',wood,3)+
   cogs(198,95,.95)+cogs(218,69,.5,16)+
   l('M123 79Q124 55 147 55',paper,4)+l('M112 100H130L138 80 150 122 163 98H180',mint,4)+
   glint(216,99,1.05)+glint(147,50,.81),
 glassOrchard:()=>shadow(182,164,92)+pipe('M180 96V39M61 41Q38 44 43 29M272 66Q310 44 288 23')+
   pair(pipe('M173 137V103Q173 74 141 75H105Q80 75 80 94M173 110V79Q173 46 132 46V16')+
     pipe('M141 75V100M89 73Q62 71 60 41')+
     g(121,46,-7,.67,sprout)+g(89,59,-91,.63,sprout)+g(148,100,-13,.44,sprout))+
   many(5,i=>{const x=[55,85,142,221,283][i],y=[47,112,123,128,112][i]
    return light(x,y,52,54,i%2?'frost':'magic')+bottle(x,y,[10,-9,4,-3,9][i],.73,[mint,red,sky,purple,mint][i])})+
   r(148,138,64,14,gold,4)+r(130,152,100,14,wood,3)+cogs(180,89,.63)+light(180,41,71,55)+bottle(180,42,0,.8,gold)+glint(168,25),
 switchyard:()=>shadow(173,138,147)+
   pair(l('M154 133 0 191M190 135 87 198',ink,9)+l('M154 133 0 191M190 135 87 198',steel,4))+
   many(2,i=>g(73+i*69,105,0,1,pile(-19,-8,5+i*2)+pile(9,-9,9-i*2)+coin(-4,-21,.89)+
    p('M-34-13H34L29 13H-27Z',wood,2.8)+r(-35,-15,70,7,gold,2)+ironWheel(-19,22,.58)+ironWheel(19,22,.58)))+
   g(205,83,0,1,r(-27,-24,52,61,red,4)+r(-35,-31,68,11,ink,3)+r(-16,-13,28,30,glass,2)+
    p('M46 8 37-41H70L64 6Z',steel,2.7)+r(34,-43,39,11,ink,2)+r(13,0,67,40,wood,11)+
    r(29,1,13,37,gold)+p('M64 34 85 34 100 52H66Z',red,3)+r(-30,33,119,9,red,2)+
    ironWheel(-6,44)+ironWheel(31,44,.78)+ironWheel(63,44,.66)+l('M-7 44H60',gold,4)+
    light(83,18,44)+dot(82,18,8,paper,2))+fade(.83,many(5,i=>o(247-i*25,30+i*1.7,10+4*i,9+i*2,steel,1)))+
   g(151,155,28,.76,r(-3,-27,6,45,steel,3)+dot(0,-24,11,red,2))+r(122,161,45,9,wood,2)+
   g(55,149,0,.52,p('M-30-28-12-17H12L30-28 25 6Q0 24-25 6Z',ink)+pairEyes(0,0,.75,gold)),
 sparring:()=>shadow()+pair(pipe('M131 118Q91 168 65 124L64 88')+r(44,100,46,16,steel,5))+
   p('M113 94H247L232 152H128Z',wood,3.8)+r(120,147,120,11,gold,4)+r(138,155,84,12,ink,2)+
   r(140,32,80,74,gold,25,3.4)+pair(r(126,46,17,40,steel,4)+dot(117,114,11,gold,3))+
   r(143,47,74,27,night,10,3)+pairEyes(180,64,1.21,wine)+r(158,82,44,12,steel,4)+dot(180,73,9,red,2.2)+dot(177,70,2,paper)+
   many(4,i=>l('M'+(166+i*9)+' 84v8',ink,3))+cogs(180,124,.74)+
   g(88,65,21,1.36,glove)+g(267,85,-24,1.55,'<g transform="scale(-1 1)">'+glove+'</g>')+
   l('M42 60 25 48M43 72 22 68M319 94 339 84M317 104H332',paper,3),
 blueprint:()=>shadow(178,165,141)+g(171,96,-7,1,
   r(-119,-61,241,126,'#204592',2,3)+fade(.31,many(14,i=>l('M'+(i*16-104)+' -57v117',sky,1))+
   many(8,i=>l('M-115 '+(14*i-48)+'h233',sky,1)))+
   r(-125,-63,15,132,glass,7)+r(112,-63,16,131,glass,7)+
   p('M-57 21-30-13 84-48 74-23 23 0 75-10 55 9 2 17 41 22 22 36-51 40Z','#243862',3,paper)+
   l('M-48 27-9-3 72-40M-38 28 23 0M-31 31 2 17M-89 8V-37H-33M99-37V14',sky,2)+
   dot(-53,23,23,'#254270',3,paper)+dot(-53,23,11,'none',2,sky)+l('M-82 23H-22M-53-5V51',paper,1.5)+
   write(-68,-16,'03',15,paper))+
   g(232,149,14,1,r(-89,-11,178,22,gold,3)+many(16,i=>l('M'+(i*10-78)+' -10v'+(i%5?7:13),ink,1.5)))+cogs(76,146,.61),
 mute:()=>shadow()+r(79,152,119,16,wood,4)+r(113,81,39,71,gold,8)+
   g(140,86,-20,1,r(-58,-20,59,40,wood,11,3)+r(-39,-28,20,56,steel,8)+
   p('M-19-13Q34-12 73-58V58Q38 16-19 15Z',gold,3)+o(73,0,25,58,wood,5,'#ffb239')+
   o(71,0,14,42,ink)+o(62,0,8,18,gold,2))+
   l('M251 28Q284 53 272 94M279 17Q312 40 305 87',paper,3.2)+
   g(237,150,0,1,r(-62,-15,124,32,wood,8)+o(0,-12,62,20,steel,2)+
    p('M-46-31Q-47-51 0-51Q45-51 46-31V-15C46 6-46 6-46-15Z',red,3)+
    o(0,-30,45,14,'#ff534b',2)+l('M-31-23Q-44-31-22-37',paper,4)+l('M-11-37 16-24M16-37-11-24',paper,4)),
 nightShift:()=>shadow(181,163,138)+r(29,123,302,43,night,21,4)+
   many(9,i=>cogs(49+i*33,144,.48,i%2*18))+
   cogs(66,63,1.15)+cogs(288,94,1.19)+g(121,74,-15,1.18,theatre(gold,true))+
   g(232,72,17,1.15,theatre(steel,false))+glint(151,39)+glint(201,93,.7)
})

// Высокие галереи цитадели.
const heart=p('M0 13C-31-7-11-22 0-9C12-22 29-8 0 13Z',red,1.8)+l('M-10-6Q-10-10-6-9',paper,1.6)
const letter=(x,y,a,s)=>g(x,y,a,s,r(-31,-22,62,43,parchment,3,2.4)+l('M-28-19 0 4 28-19M-28 17-11-4M28 17 11-4','#b4663f',1.8)+g(0,1,0,.8,heart))
const palm=p('M39 132Q54 111 78 124L51 62Q47 47 62 50L99 89 113 91 103 66Q101 56 113 57L142 81Q164 93 163 137L139 161 79 149Z',parchment,3.8)+
 p('M108 76Q119 105 145 116L124 114 99 97 64 58 99 89 111 91Z','#e99862',0)+
 l('M111 90Q119 105 143 114M68 97 91 113M77 128 90 130','#9c5449',2.4)+
 p('M20 171Q81 128 145 142L166 183H20Z',red,3)+p('M45 155Q106 126 145 140L159 165Q91 147 35 175Z',parchment,3)
const icePeak=(x,y,a,s)=>g(x,y,a,s,p('M-24 34-7-12-14-26 0-57 14-26 7-12 24 34Z',glass,2,'#30366c')+
 p('M0-57 11-26 5-12 19 29 1 11Z',paper,0)+l('M-12-23 0-15-1 16',sky,1.7))
const frostRose=(x,y,a,s)=>g(x,y,a,s,
 l('M0 1Q-11 38 0 78','#2e705b',6)+g(8,41,20,.82,sprout)+g(-16,52,-93,.56,sprout)+
 many(5,i=>g(0,0,i*72,1,p('M-18 5Q-31-27-13-31Q9-35 22-4L1 4Z',red,1.9)))+
 p('M-13 13C-26-16 9-27 16-6Q21 12 3 12Q-12 13-9 0T5 2L1 6',red,2.8)+
 l('M-19-7Q-16-19-2-19M9 10Q19 5 17-4','#ffa79d',2.7))
Object.assign(scenes,{
 thaw:()=>shadow(169,162,140)+o(177,134,147,44,steel,4,'#a9eeff')+o(180,137,123,29,'#253464',3)+
   o(186,142,88,16,'none',1.5,sky)+
   g(168,89,-25,1,p('M-58 2Q-85-39-105-24L-88 3-99 31Q-75 35-58 9Z',red,3)+
    p('M-35-16Q-24-54 15-46L48-28',red,3)+p('M-69 0Q30-89 84 1Q30 74-69 0Z',gold,3)+
    many(4,i=>g(-40+i*18,0,0,1,l('M0-14Q20-8 4 2Q18 7 0 15','#b3632a',2.1)))+
    p('M9 2Q4 19-28 24Q-20-2 9 2Z',red,2)+l('M41-25Q23-6 39 21',ink,2.5)+
    dot(54,-6,9,ink)+dot(51,-9,3,paper)+l('M66 2Q75 6 80 0',ink,2.3))+
   key(246,61,-18,1.23)+glint(264,93)+
   p('M32 135 56 112 78 123 61 89 112 124 148 128 105 143Z',sky,2)+
   many(5,i=>dot(76+i*17,78+i%3*21,2.5+i%2,sky,1,paper))+snowflake(247,141,.73),
 whiteStag:()=>shadow()+light(180,54,151,108,'frost')+
   fade(.78,many(8,i=>p('M24 '+(50+i*3)+'Q72 89 141 '+(28+i*3)+'Q201 2 247 47T337 '+(34+i*3),
    'none',5,[mint,sky,'#aaa5ff','#bd82ff'][i>>1])))+
   pair(p('M169 110Q123 102 101 60L69 51 60 17 79 41 96 44 87 14 112 46 131 40 127 17 145 40 126 64 110 58 153 89 141 56 162 72Z',parchment,2.4)+
    p('M158 95Q85 63 111 98Q128 118 155 112Z',steel,2)+diamond(102,57,mint,.61)+glint(104,46))+
   p('M144 100 180 72 216 100 197 144 202 171H151L163 144Z',steel,2.8)+
   p('M146 99Q161 75 182 84Q219 88 209 115L193 145 180 151 165 144Z','#f4f9ff',2.7)+
   pair(o(161,110,4,7,ink)+dot(162,108,1.5,paper))+o(180,139,9,6,ink)+
   diamond(180,95,mint,.93)+snowflake(252,140,.9)+glint(184,69,1.2),
 lastTrain:()=>r(6,7,348,180,'#1c2556',10,0)+dot(255,66,42,'#fff2c3')+light(255,66,100,95,'frost')+
   many(12,i=>icePeak(19+30*i,135+(i*22)%36,0,[.72,1.2,1.05][i%3]))+
   p('M5 61 37 78 51 118 65 113 103 166 271 154 293 107 311 111 355 62V190H5Z','#302758',2)+
   l('M0 76 360 6M0 84 360 14',ink,3.4)+
   g(176,65,-11,1,r(-43,-30,86,10,night,3)+ironWheel(-24,-24,.64)+ironWheel(25,-24,.64)+r(-7,-17,14,39,gold,3))+
   g(174,123,3,1,r(-55,-45,110,91,red,20,3.6)+r(-62,-46,124,13,red,4)+
    many(3,i=>r(-47+i*33,-26,28,39,parchment,4))+r(-57,17,114,10,gold,3)+
    g(0,23,0,.52,p('M-21-19 18-19V19H-21Z',wood)+snowflake(0,0,.95))+
    l('M-43-13-35-21M-10 5 6-14M27-9 36-19',paper,3))+
   snowflake(68,76,.98)+snowflake(274,134,.61),
 polarDuel:()=>r(35,128,290,60,'#23234d',2,0)+
   p('M33 59 64 36 83 126 151 173 110 196H23Z M331 24 292 69 271 121 242 149 258 190H340Z','#3a4074',2.6)+
   p('M71 112Q186 170 297 93L300 112Q197 167 72 131Z',glass,3)+
   l('M75 112Q186 166 297 93',paper,4)+pairEyes(194,164,.6,sky)+
   g(194,82,0,1,p('M-3-15Q11-26 47-42L80-31 70-18 86-5Q58-11 27 17Z',purple,2.8)+
    p('M-20 1-37 31-31 33-43 50-17 53-4 26 12 32 19 50 42 46 26 21 29 11Z',steel,3)+
    p('M-39-18-8-28 36-11 17 19-5 25-32 10Z',glass,3)+
    p('M-32-37-15-58 17-38 12-9-9 0-31-14Z',steel,3)+
    p('M-31-32-13-24 16-34 2-23-8-11-13-21-24-21Z',night,1.7)+
    p('M-18-6 10-16 41-4 9 39-12 20Z',steel,2.5)+diamond(8,6,sky,1.3)+
    g(-39,0,-13,1,r(-3,-34,6,91,wood,3)+p('M0-68 13-36 0-29-12-36Z',glass,2.8)+l('M0-60V-35',paper,2))+dot(-39,-1,8,steel,2))+
   glint(152,54,1.2)+glint(226,75)+snowflake(269,161,.75),
 mailBag:()=>shadow()+r(185,112,23,59,wood,4)+p('M109 73Q108 39 144 39H248Q274 39 274 76V130H109Z',red,3)+
   p('M109 76Q109 40 143 40Q177 40 177 76V129H109Z',night,3)+
   p('M109 129 58 153C40 168 84 178 113 166L177 129Z',red,3)+
   l('M240 94V33',gold,6)+p('M238 33 280 26 276 49 240 52Z',gold,2)+dot(240,96,10,gold,2.5)+
   fade(.84,l('M131 106Q17 64 90 33Q133 18 179 56T335 87M43 43Q66 8 112 19M271 111 345 94',paper,2.2))+
   letter(138,89,-27,.87)+letter(72,79,22,.86)+letter(119,28,-5,.54)+letter(194,62,21,.66)+letter(289,125,-14,1.16)+
   snowflake(61,131,.73)+glint(184,36),
 iceRoses:()=>shadow(180,158,133)+p('M46 57 118 22 266 26 320 91 276 166 116 178 38 139Z','#1e3969',4)+
   frostRose(115,84,-20,.91)+frostRose(234,84,29,.92)+frostRose(179,64,-4,1.14)+
   p('M203 121 205 100 211 107 233 94 222 113 218 109Z M230 123 241 115 236 129 245 128 225 145Z',ink,1.4)+
   p('M46 57 118 22 266 26 320 91 276 166 116 178 38 139Z','#62e8ff29',3,sky)+
   p('M47 58 119 23 147 23 61 119Z M229 28 267 26 100 171 78 159Z M240 169 311 87 278 165Z','#ddffff52',0)+
   l('M42 101 105 125 162 108 136 89 158 95 160 74M156 108 189 115 165 144 199 173M191 114 241 123 306 72M241 124 263 125 303 162',paper,2.4)+
   snowflake(74,76,.71)+glint(154,109,1.2)+glint(282,64),
 firstMatch:()=>pair(p('M21 184V98Q21 10 180 16V179Z','#383554',3))+
   p('M54 181V103C54 6 304 6 304 108V184Z',night,4)+
   many(11,i=>r(66+i*22,88+Math.abs(i-5)*4,8,67,'#3f364c',3))+
   many(9,i=>g(67+i*28,50+Math.pow(i-4,2)*2,-50+i*12,1,p('M-13-24H15L12 5H-11Z','#534866',2)))+
   pair(palm)+light(180,95,111,113)+r(177,89,6,68,parchment,3)+dot(180,91,7,red,2)+
   flame(180,94,1.71)+glint(213,64,.89)+glint(153,81,.5)
})

// Улики с праздника, из пневмопочты и из галереи первых турниров.
const pastry=(x,y)=>g(x,y,-7,1,
 p('M-65 19-87-45-49-25-37-56-15-31 0-67 17-28 40-57 50-25 88-38 61 24Z',wood,4)+
 p('M-79-37-47-21-38-48-15-28 0-60 15-24 38-50 47-20 79-32 73-15Q63-18 59-4T45-11Q37-23 32-11T8-12Q7-6 2 4T-10-10Q-21-19-28-10T-44-11L-57-14Q-63-4-70-9Z',paper,1.3)+
 r(-68,5,132,27,parchment,10,3.8)+l('M-62 13H60','#fffaaf',3)+
 many(7,i=>dot(-52+i*17,20,5,red,1.5))+[-37,0,39].map((x,i)=>dot(x,[-53,-66,-55][i],7,red,2)).join(''))
const cocoa=(x,y,s,color)=>g(x,y,0,s,
 l('M16-15C45-27 45 12 14 7',ink,12)+l('M16-15C45-27 45 12 14 7','#ffcf81',6)+o(0,21,30,4,steel,2)+
 p('M-22-20H22Q22 21 9 21H-10Q-22 20-22-20Z',color,2.4)+o(0,-20,22,6,parchment,2)+o(0,-20,18,4,wood)+
 g(-5,-21,-19,1,r(-6,-6,12,10,paper,3,1.5))+glint(-7,1,.8))
Object.assign(scenes,{
 tornStub:()=>shadow(169,172,140)+pile(306,166,6)+pile(279,172,3)+
  g(103,112,-10,1,dot(-33,-39,26,steel,4)+dot(-33,-39,15,'#ffb1b8',1)+dot(33,-39,27,steel,4)+dot(33,-39,14,'#ffb1b8',1)+
   r(-39,0,78,59,purple,16,3)+p('M-16 21 0 46 20 21',paper,2)+
   p('M-45-10C-52-67 42-64 43-15Q44 21 0 29Q-42 26-45-10Z',steel,3)+
   [-18,16].map(x=>o(x,-15,6,9,ink)+dot(x+1,-19,2.5,paper)).join('')+
   o(0,2,9,5,wine,2)+l('M-6 12 0 8 8 12M-27 2-54-4M-24 6-50 12M26 2 54 1M23 7 47 15',ink,2))+
  g(217,85,11,1,p('M-55-64H60V51L44 45 33 54 20 47 12 60-8 49-20 55-32 47-55 54Z',parchment,3)+
   r(-44,-54,92,80,'none',1,2.3,'#a04135')+write(2,-32,'СТАВКА',15)+l('M-38-24H40M-38-15H40M-38-7H4','#91402d',2.2)+
   dot(16,12,20,red,2.4)+write(16,18,'?',21,paper))+o(159,112,11,8,steel,2)+coin(214,165,1.25,34),
 chute:()=>shadow(192,168,145)+
  g(161,60,-10,1,r(-106,-42,220,86,wood,5,4)+many(6,i=>r(-99+i*36,-38,30,79,wood,1,1.5)))+
  p('M62 88H289L328 146H31Z',night,4)+pastry(180,105)+
  p('M32 126 86 110 107 148H275L307 123 326 166 293 174H56Z',wood,3)+
  r(58,126,247,52,wood,4,4)+pair(r(74,127,17,50,steel,1,3)+dot(82,137,3,ink)+dot(82,167,3,ink))+
  r(128,133,103,34,parchment,2,2)+write(180,154,'ОБРАЗЕЦ',14)+glint(154,49,1.45)+glint(266,76),
 brassTube:()=>shadow(200,153,148)+
  p('M74-4V36Q74 73 111 73H260Q285 73 285 46V-5H333V62Q333 117 271 117H105Q29 117 29 45V-4Z',wood,4)+
  l('M39 0V37Q38 96 102 96H271Q314 93 314 52V0','#ffcc7c',6)+pair(r(19,28,63,18,gold,5,3))+
  r(157,6,49,111,steel,3,3)+r(147,42,69,15,gold,4,3)+
  g(183,94,0,1,dot(0,0,47,gold,4)+dot(0,0,36,ink,2)+
   many(8,i=>g(0,0,i*45,1,dot(0,-42,3,steel,1.2))))+
  light(175,95,71,76,'frost')+letter(150,117,-28,1.41)+cogs(267,132,.89,17)+cogs(304,151,.55)+glint(114,65,1.4),
 cheerReel:()=>shadow(180,166,130)+r(79,98,204,62,wood,9,3)+
  g(143,96,-25,1,p('M-25 17 70-12 100-46V56L67 28-29 31Z',gold,4)+o(102,5,24,52,gold,3)+o(103,5,17,44,wood,2)+o(100,4,11,29,ink)+glint(80,-25,1.5))+
  g(104,87,0,1,dot(0,0,55,steel,4)+dot(0,0,45,ink,2)+dot(0,0,40,wood,2)+
   many(6,i=>g(0,0,i*60,1,dot(0,-26,10,ink,1.6,peach)))+dot(0,0,13,gold,2))+
  l('M64 121Q39 154 87 160T186 155Q202 149 198 139',ink,7)+
  r(171,116,94,29,parchment,4,2)+write(218,135,'ОВАЦИИ',13)+
  l('M275 41 294 24M285 62 321 47M288 78 310 81',paper,4)+cogs(267,156,.65),
 cocoaFinal:()=>shadow(180,157,150)+o(178,132,150,45,wood,4)+
  many(5,i=>cocoa(60+i*54,106-Math.sin(i*.8)*24,.8,[red,purple,glass,red,purple][i]))+
  cocoa(107,128,1,glass)+cocoa(254,131,1,gold)+light(181,109,66,79,'frost')+
  cocoa(176,143,1.32,red)+g(180,106,-26,.86,p('M-7 10V-27H57V-11H26V10Z',gold,3)+dot(2,-4,19,gold,3)+
   dot(1,-5,9,ink,2)+r(25,-28,8,8,ink))+l('M232 88Q273 54 249 38T264 9','#fff2d6c9',3)+glint(144,102),
 oddsDesk:()=>shadow(180,168,135)+g(171,93,-4,1,
  r(-133,-76,266,152,wood,6,4)+r(-113,-58,226,116,night,4,3)+
  many(4,j=>g(0,-42+j*28,0,1,l('M-111 0H112',steel,3)+
   many(8,i=>o(i*19-99+(i>j+1?63:0),0,9,13,i===1&&j===2?red:gold,2))))+
  light(-80,14,32,31)+glint(-84,8,.95)+
  pairEyes(-30,-30,.49,sky))+g(252,143,-11,.92,r(-46,-22,92,44,parchment,4,3)+write(0,8,'1,6%',24))+feather(305,127,25,1.06,glass)
})

// Четыре вида окружения в комнатах и отдельный сюжет на переднем плане.
// У миниатюр остаются палитра и предметы, архитектура нужна только для разворота.
const venues={
 harbor:{
  hues:['0b1c37 25838a 1c4066','26747d 131534'],rim:mint,glow:'frost',
  draw:()=>pair(l('M46 0V129M16 43H84',ink,5)+p('M42 14 29 89H9ZM50 14Q77 46 90 89H50Z','#4ab2af',2)+
   p('M2 91Q49 103 104 90L82 112H16Z',wood)+r(4,77,6,54,wood)+l('M18 116H50M55 121H116',sky,1.2))+
   l('M0 12Q170 82 360 12',ink,3)+pair(g(91,43,16,.62,chime(0,0,0)))
 },
 greenhouse:{
  hues:['183440 19785d a1c949','317853 151b36'],rim:'#c4f972',glow:'magic',
  draw:()=>pair(l('M0 38H180M0 88H180M155 0Q41 35 26 126M166 0Q90 50 89 126',ink,5)+
   l('M5 0Q77 48 32 102L25 123','#194338',9)+
   many(4,i=>g(36+i%2*13,23+i*28,i%2?53:-110,1.1,sprout)))
 },
 hearth:{
  hues:['170e23 952834 ffb448','7e2a38 270d20'],rim:'#ffb158',glow:'amber',
  draw:()=>pair(p('M0 0H142L93 36 66 40 56 85 3 126Z',night)+
   p('M9 10 54 20 52 39 22 31 39 72 12 111 19 70Z',red)+
   p('M3 130 26 74 33 115 56 61 54 95 83 65 91 130Z',wood,3)+
   l('M12 116 25 86 31 124M44 120 51 98 68 93 79 74M73 122 90 102',peach,3)+flame(61,124,.78))
 },
 library:{
  hues:['180f39 574fa0 321a69','53266c 1b1229'],rim:'#ceb5ff',glow:'magic',
  draw:()=>pair(many(3,j=>g(6,5+j*42,0,1,
   many(6,i=>g(7+i*13,39,i===4?-13:0,1,r(-6,-32-i%3*3,11,32+i%3*3,[red,purple,wood,glass][(i+j)%4])+r(-6,-9,11,4,gold,0,1)))+r(-4,39,89,6,wood)))+candle(92,126,.86))
 }
}
const poolEyes=(x,y,n=1)=>g(x,y,0,n,reflect(o(10,0,5,8,ink)+dot(8,-3,1.8,paper)))
const nest=(x,y,s=1)=>g(x,y,0,s,p('M-51-7Q-34 34 8 24Q47 27 57-7Q5 6-51-7Z',wood,3)+
 l('M-52-6 28 20M-43 13 54-7M-32 19 51 2M-46 6 36 21','#ffd275',3))
const leaf=(x,y,a,s=1)=>g(x,y,a,s,sprout)
const blossom=(x,y,s=1,c=purple)=>g(x,y,0,s,
 many(6,i=>g(0,0,i*60,1,p('M0 1Q-28-29-3-39Q23-30 0 1Z',c,2)+l('M-1-8-4-29','#fff3bd9e',2.2)))+dot(0,0,12,gold,2.4))
const openBook=(x,y,s=1)=>g(x,y,0,s,p('M-91-35-16-18H16L91-35V46L0 61-91 46Z',red,4)+
 reflect(p('M0-28Q30-52 82-45V37Q38 33 0 53Z',parchment,3)+l('M8-17Q42-35 77-31M8-8Q49-24 73-21M8 36Q35 21 73 24','#944624',2)))
const waves=y=>many(2,i=>g(-14,y+i*9,0,1,l('M0 0q20-9 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0',i?mint:sky,3)))
const buoy=(x,y,s)=>g(x,y,-4,s,r(-4,-91,8,54,steel)+light(0,-95,65,56)+r(-15,-109,30,29,gold,5,3)+
 p('M-18-110 0-127 18-110Z',red)+r(-8,-105,16,19,paper,2,1.7)+
 p('M-46 0-24-58H24L46 0Z',red,4)+p('M-30-43H30L35-29H-36Z',steel,2)+r(-56,-13,112,23,wood,10,3)+
 l('M-17-33-10-49M0-108V-81',ink,3)+glint(0,-94,1.6))
const droplets=(x,y)=>many(7,i=>dot(x+Math.cos(i*3)*13,y-i*12,2+i%4,'#9bffff60',1,sky))
Object.assign(scenes,{
 lowTide:()=>shadow()+droplets(80,131)+droplets(238,77)+
  g(175,99,10,1,l('M52 5Q126 36 99-21T139-92',ink,17)+l('M52 5Q126 36 99-21T139-92',wood,10)+
   r(-43,-79,79,20,steel,4,3)+r(-71,-20,143,41,steel,4,3)+dot(0,0,61,gold,4)+dot(0,0,48,steel,3)+
   dot(0,0,40,night,3)+pairEyes(0,-2,.81,sky)+pile(4,32,5)+l('M-30-22V24M27-26V25M-38 2H39',steel,3)+
   many(10,i=>g(0,0,36*i,1,dot(0,-54,3,steel,1)))+r(-62,46,124,17,gold,6,3)+glint(-43,-34,1.2))+
  waves(154)+coin(224,167,1.14),
 crabInn:()=>shadow(184,161,135)+
  g(173,112,0,1,reflect(l('M22-5 72-18 83 27M31 19 65 13 77 43M31 27 57 29 63 47',ink,13)+
   l('M22-5 72-18 83 27M31 19 65 13 77 43M31 27 57 29 63 47',wine,7)+
   p('M69-14Q31-44 66-60L70-36 88-56Q99-29 69-14Z',red,3))+
   o(0,4,56,40,red,4)+p('M-31-31V-57Q-59-75-28-79Q-5-101 15-84Q59-86 36-56V-31Z',steel,3)+
   r(-32,-47,69,14,paper,3,2)+poolEyes(0,-7,1.3)+l('M-9 8Q0 21 12 7',ink,3))+
  g(73,98,-35,.82,r(-4,-68,9,91,steel,5)+o(1,21,24,17,steel,3)+o(0,15,20,9,wood,1))+
  pair(o(80,163,45,11,steel,2.7)+o(80,159,35,7,gold,1.7))+
  l('M197 128Q245 144 211 162',ink,12)+l('M197 128Q245 144 211 162',red,7)+
  p('M217 158Q203 144 177 147L194 159 175 168Q198 182 217 158Z',red,3)+
  g(160,160,6,.68,p('M-16-16-22-35 2-29 19-36 13-16Q48 17 10 29Q-47 34-16-16Z',wood,4)+r(-17,-18,32,8,gold,3,2)+coin(-1,8,1.2)),
 signalBuoy:()=>buoy(283,107,.48)+waves(110)+shadow(147,154,90)+buoy(146,155,1.05)+
  l('M90 69Q51 44 87 27M66 79Q17 44 59 17M190 27Q225 37 210 66M217 18Q248 34 230 76',paper,3)+
  waves(156)+glint(118,60,1.29),
 pearlCourt:()=>halo(180,101,sky)+shadow()+
  p('M156 144Q46 58 104 47Q99 14 150 31Q177 3 205 31Q251 12 253 49Q310 64 203 144Z',purple,4)+
  l('M105 48 180 140 252 49M149 32 180 142 206 30',paper,3)+light(180,109,91,79,'frost')+
  dot(180,109,42,steel,3)+dot(167,93,12,paper)+g(180,112,0,.68,royal)+
  p('M93 134Q175 169 270 133Q251 183 180 176Q108 182 93 134Z',red,3)+
  pair(g(58,111,-8,.88,p('M-15-2-42-20-35 8-46 30-10 14Z',glass)+o(0,0,34,25,glass,2.8)+
   many(5,i=>dot(-23+i*12,-20-(i%2)*5,12,steel,2))+dot(19,-2,5,ink)+l('M24 7H33',ink,2))),
 seedClock:()=>shadow()+dot(181,100,75,wood,4)+dot(181,100,66,parchment,3)+
  many(12,i=>g(181,100,i*30,1,r(-2,-62,5,11,gold)))+
  l('M181 100Q168 61 181 49M181 100Q214 92 218 64','#116c3c',7)+
  leaf(195,41,6,.86)+leaf(231,66,43,.74)+
  o(166,49,15,17,red,2)+o(183,49,14,17,red,2)+dot(181,100,8,gold,2)+
  g(182,140,0,.8,o(0,0,13,16,wood,2)+leaf(14,-18,0,.68))+glint(161,42)+
  leaf(78,139,220,1.6)+leaf(276,142,40,1.4),
 sleepyVine:()=>shadow(180,164,92)+l('M86 0Q44 38 86 79C123 111 86 176 188 164Q263 161 267 105T317 0',ink,19)+
  l('M86 0Q44 38 86 79C123 111 86 176 188 164Q263 161 267 105T317 0','#5baf5e',12)+
  leaf(85,57,195,1.5)+leaf(258,85,200,1.3)+blossom(299,45,.82)+
  many(3,i=>g(143+i*38,i===1?83:96,i*13-13,1,
   o(0,15,25,28,i===1?purple:glass,2.6)+dot(0,-4,21,gold,2.8)+l('M-14-6Q-10-1-6-6M6-6Q10-1 14-6',ink,2)+
   p('M-6-2H6L0 5Z',red,1.5)+p('M-14-22 -8-32 0-22Z',gold,2)))+
  nest(180,123,1.36)+key(222,144,-53,.72),
 orchidStill:()=>shadow()+l('M86 157Q115 16 180 53L189 75','#165042',10)+leaf(108,105,4,1.6)+
  blossom(176,63,1.06)+p('M184 81Q161 99 183 103Q194 97 184 81Z',mint,2)+
  g(188,135,0,1,p('M-18-28H18L10-21V-9L36 24H-34L-10-9V-21Z',glass,3)+p('M-17 5H17L29 20H-29Z',mint,1))+
  bottle(96,128,-12,1.27,purple)+bottle(268,129,17,1.4,mint)+
  r(65,132,52,21,parchment,1)+write(91,147,'ЯД',14)+r(237,132,71,21,parchment,1)+write(272,147,'НЕ ЯД',14),
 thornOpera:()=>shadow()+l('M181 160Q201 129 174 77',ink,14)+l('M181 160Q201 129 174 77','#73c650',8)+
  leaf(138,113,-79,1.4)+leaf(220,115,8,1.37)+blossom(173,76,1.38,red)+
  dot(173,76,24,gold,3)+l('M157 66Q163 61 167 67M178 66Q184 61 190 66',ink,2)+
  o(174,81,8,10,ink)+o(174,87,5,2,wine)+
  g(89,80,-13,.8,note(sky))+g(260,87,12,1,note(paper))+
  pair(p('M40 43 62 61 38 78ZM82 115 63 154 42 129ZM103 46 117 17 130 33Z',glass,2)),
 coinMould:()=>shadow(184,156,132)+anvil(180,137,1.04)+
  pair(g(115,89,-10,1,dot(0,0,57,gold,4)+dot(0,0,47,wood,3)+
   p('M-16 29Q-22 26-9 21L-9 9Q-25 4-23-14Q-19-40 8-26L20-10 26-2H18Q17 10 6 10V20L21 29Z',gold,2.2)+
   many(16,i=>g(0,0,22.5*i,1,dot(0,-51,2.5,paper,0)))+glint(-34,-37,1.2)))+
  g(241,62,7,.71,royal)+pile(176,168,4)+coin(204,166),
 coalNest:()=>shadow()+l('M260 118 355 46',ink,20)+l('M260 118 355 46',wood,12)+
  light(167,91,122,98)+many(6,i=>flame(99+i*28,128,1+i%3*.45))+
  p('M123 95Q124 52 169 20Q207 31 218 94L201 128H140Z',red,4)+
  p('M128 81 158 69 168 81 185 63 211 72 209 101 186 91 162 106 139 98Z',night,2)+
  dot(158,82,6,paper)+dot(160,84,3,ink)+p('M175 81 211 85 181 98Z',gold,2.4)+
  p('M74 111H275Q261 174 180 172Q94 175 74 111Z',steel,4)+r(70,108,211,12,wood,4,3)+
  many(6,i=>dot(109+i*25,131,4,gold,1.6)),
 ashBellows:()=>shadow(168,167,145)+
  g(129,132,-7,1,p('M-35-24 148-8V8L-35 24Z',red,3)+
   many(6,i=>l(`M${-17+i*17} -18v35`,'#8d503c',6))+r(-83,-28,173,10,wood,4)+r(-83,17,173,10,wood,4)+
   p('M95-13H142L161-4V4L139 13H95Z',gold,2.2))+
  g(118,81,5,.9,r(-56,-23,106,43,purple,20,3)+dot(29,-3,29,peach,3)+
   p('M58-16Q53-51-1-39L-32-14Q-2-25 14-13Z',red,2)+dot(-30,-16,10,paper,2)+
   l('M22-5Q28-1 32-6M39-7Q43-3 48-6',ink,2.5)+o(38,8,6,8,ink))+
  flame(287,140,2.13)+g(286,75,0,.8,p('M0 3Q-14-11-55-8L-45-24-59-45Q-25-38 0-11Q31-35 49-41L37-14 51-6Q24-7 0 3Z',gold,2)+dot(0,-12,8,red,2)),
 riverGold:()=>p('M55 124 99 56 140 75 174 26 210 54 255 40 300 120Z',night,4)+
  p('M88 127 119 89 154 95 204 56 227 91 267 80 220 121 335 159 181 195 31 170Z',gold,3)+
  l('M191 72 166 124 126 145 236 168M244 98 185 129 292 160',paper,3)+
  g(94,103,34,1.2,r(-6,-39,12,105,wood,4,2.8)+p('M-60-26Q-11-59 56-23Q13-30 0-18Q-19-33-60-26Z',steel,3))+
  g(246,139,-7,.89,r(-57,-20,114,40,wood,5,3)+write(0,7,'ЖАДИНА',19,paper))+
  glint(216,88,1.51)+glint(174,140,1.1),
 marginFox:()=>shadow(175,157,138)+openBook(174,94,1.41)+
  g(138,84,12,.89,p('M1 34Q-56 49-59 7Q-26 22-41-34Q-4-27-12 9Z','#f57b38',3)+
   p('M-43-32Q-36-13-41-3L-23-8-17-4Q-23-29-43-32Z',paper,2)+
   p('M-18 43-16-8-26-41-3-23 27-40 21-7 41 2 17 11 22 39Z','#ff8838',3)+
   p('M-20-9 3 1 31-4 39 3 13 14 3 36-9 10Z',paper,1.6)+dot(35,0,5,ink)+poolEyes(0,-10,.7))+
  g(244,99,-11,.86,r(-20,-13,42,38,wood)+p('M-31-9 0-36 31-9Z',red,3)+dot(0,6,12,parchment,2)+
   p('M6 4 17 7 6 10Z',gold)+dot(3,3,2,ink))+feather(296,76,25,.75),
 bookReturn:()=>shadow(180,164,130)+r(84,36,195,126,wood,10,4)+r(101,59,161,43,gold,3,3)+r(110,66,142,29,ink,6,2)+
  write(180,129,'ВОЗВРАТ',16,paper)+l('M132 80Q60 178 257 141',ink,26)+l('M132 80Q60 178 257 141',wine,19)+
  g(257,116,8,1,p('M-32 15Q-45-8-38-57L-11-42 32-59Q43-23 34 17Q30 49-4 48Q-31 45-32 15Z',wood,3.8)+
   reflect(dot(17,-17,21,parchment,3))+poolEyes(-2,-16,1.18)+p('M-6-5H8L0 11Z',gold)+
   p('M-23 34 22 35 10 17-11 17Z',red))+g(83,161,-8,1,r(-37,-28,74,27,glass,2)+r(-41,-10,81,18,purple)),
 inkWell:()=>shadow(180,158,137)+openBook(143,102,1.18)+feather(211,105,28,1.31,gold)+
  l('M72 105Q81 85 79 119Q130 69 116 115Q100 128 81 102M156 126Q168 92 193 111T205 103M181 123H220',ink,3.4)+
  dot(213,107,4,ink)+g(269,126,0,1,
   p('M-19-26H19L29-8 26 33H-25L-29-8Z',purple,3)+r(-19,-29,38,11,gold,3)+o(0,-28,18,4,ink)+
   r(-23,-5,46,24,parchment,5,1.7)+diamond(0,7,ink,.65))+glint(257,55,1.36),
 foldedStair:()=>shadow(176,161,143)+
  many(5,i=>g(64+i*59,155-i*25,-6,1,l('M-38 0H36V7H-38Z',ink,7)+
   p('M-37-23H37V10H-37Z',parchment,2.4)+p('M-37-23 0 0 37-23Z',paper,2)+
   dot(0,-2,7,red,1)+coin(18,-32,.63,i*19)))+
  g(156,57,-12,.87,r(-39,-28,78,56,parchment,3,3)+g(0,4,0,.72,royal))+
  feather(264,149,44,.68,glass)+glint(111,42,1.2)+glint(204,75)
})

Object.assign(scenes,expansionScenes({
 ink,night,paper,peach,wine,sky,mint,gold,steel,wood,red,purple,glass,parchment,
 p,l,r,o,dot,g,reflect,many,light,glint,shadow,diamond,flame,candle,coin,card,
 feather,bottle,halo,cogs,note,royal,letter,key,leaf,blossom,openBook,waves,poolEyes,anvil
}))

let serial=0
function illustrate(id,compact){
 const {act,rare,biome}=EVENTS[id],venue=venues[biome]
 const palette=venue?.glow||(act===3?'frost':'amber')
 const body=r(0,0,360,200,'url(#ev-wall)',0,0)+
  (compact?'':fade(.76,venue?venue.draw():backdrop(act)))+ground(act)+light(180,87,164,103,palette)+
  '<g class="ev-subject">'+scenes[id]()+'</g>'+(compact?'':motes(act))+frame(act,rare,venue)
 // В списке и открытой поверх него главе ссылки на градиенты не должны пересекаться.
 const uid='evt'+(++serial)+'-'
 const defs=pigments(act,venue)
 return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 360 200" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}</defs>${body}</svg>`
  .replace(/(id="|#)ev-/g,'$1'+uid)
}
export const eventSceneArt=id=>illustrate(id,false)
export const eventArt=id=>illustrate(id,true)
