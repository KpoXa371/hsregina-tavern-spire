import {EVENTS} from './content.mjs'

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
function pigments(act){
 const scene=[null,['452339 9a4f3a 36192c','6b3140 270f2c'],['2b1933 8b382b 26152b','6d3542 180e25'],['28225f 579ed9 a597f4','5582b1 211c4f']][act]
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
function frame(act,rare){
 const trim=rare?gold:[null,'#e6a668','#fa954e','#a6ecff'][act]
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

let serial=0
function illustrate(id,compact){
 const {act,rare}=EVENTS[id]
 const palette=act===3?'frost':'amber'
 const body=r(0,0,360,200,'url(#ev-wall)',0,0)+
  (compact?'':fade(.76,backdrop(act)))+ground(act)+light(180,87,164,103,palette)+
  '<g class="ev-subject">'+scenes[id]()+'</g>'+(compact?'':motes(act))+frame(act,rare)
 // В списке и открытой поверх него главе ссылки на градиенты не должны пересекаться.
 const uid='evt'+(++serial)+'-'
 const defs=pigments(act)
 return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 360 200" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}</defs>${body}</svg>`
  .replace(/(id="|#)ev-/g,'$1'+uid)
}
export const eventSceneArt=id=>illustrate(id,false)
export const eventArt=id=>illustrate(id,true)
