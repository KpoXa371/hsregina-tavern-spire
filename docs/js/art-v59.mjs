// Координаты отсчитываются от центра миниатюры 160 × 100.
// Каждый рисунок собирается при открытии карты, без фильтров и анимаций.
export function art59({
 gallery,p,l,e,at,pair,repeat,wheel,stars,jewel,gearRing,bolt,ink,ivory,gold,
 crown,fire,coin,feather,heart,moon,sun,crystal,bell,mirror,skull,clockFace,tornado,fan,
 droneBadge,seal,looseFlame,cardStock,wings,cometBits,orbitArrow,glassTube,poisonDrop,
 copperPot,spiritNote,nautical,hunterHorn,drakeWing,drakePup,scales,egg,song,nest,
 sword,vine,lensEye,rootTree,briarTail,roundShield,talons,openBook
}){
 // У прямой линии нет ширины или высоты для SVG-градиента.
 const line={ice:'#6aecff',ruby:'#dc2756',acid:'#c7eb42',sun:gold,brass:'#d18c42',metal:'#adcde8',wood:'#b5693b',bone:ivory,blue:'#4482d3',pine:'#20835d',violet:'#a25fe4',red:'#ed4756',mint:'#68ffa4'}
 const rim=(d,c='sun',w=6)=>l(d,ink,w+4)+l(d,line[c]||c,w)
 const shine=stars([[-34,-24,8],[32,-17,5],[27,25,9]])
 const beam=p('M-42-5H42V6H-42Z','wood')+l('M-37-1H-14M7 1H30',gold,1.8)
 const hinge=p('M-31-7L-8-16H6V16H-8L-31 7-41 0Z','sun')+e(-25,0,3,'brass')+e(-9,0,3,'brass')
 const door=p('M-24 34V-11A24 23 0 0 1 24-11V34Z','wood',4)+l('M-8-30V32M8-30V32')+
  at(-20,-10,.6,hinge,180)+at(-20,21,.6,hinge,180)+e(15,9,5,'sun')
 const mug=c=>rim('M14-10Q48-18 36 4Q31 14 17 12','brass',7)+
  p('M-24-16H21L16 26H-20Z',c,3)+e(-2,-16,23,'night',3,ink,8)+l('M-18-17Q-6-23 13-17M-17-5L-14 17',ivory,3)+rim('M-20 23H17','sun',4)
 const rails=repeat(5,i=>at((i-2)*18,0,1,rim('M0-12V12','metal',4)+e(0,0,5,'brass')))
 const rope=pair(rim('M39 21V-11M30 23H48','sun')+e(39,-17,9,'sun')+jewel(39,-17,4))
 const lamp=rim('M0-26V-34','sun')+p('M-20-10L0-27 20-10 14 19 0 28-14 19Z','brass',3)+
  p('M-13-8H13L9 14H-9Z','sun')+stars([[0,1,11]])+rim('M-19-9H19M-14 18H14','metal',4)
 const arch=p('M-26 35V-5Q-26-26 0-40Q26-26 26-5V35Z','ice',5)+l('M0-35V34M-26-2L25 29M26-2L-25 29M-22-20L0-4 22-20',ink,3)
 const stool=pair(rim('M11 4L20 30','wood',8))+e(0,4,23,'wood',3,ink,10)+e(0,-2,24,'red',3,ink,9)
 const drapes=pair(p('M2-46H51V39L27 27 38-4Q10-13 2-46Z','red')+l('M12-45Q19-24 43-12',gold,2.4)+rim('M34-3L50-7','sun',4))
 const strings=e(-10,14,17,'wood')+e(-3,4,13,'sun')+e(-7,9,6,'night')+rim('M-12 17L22-26','bone',4)+rim('M18-25L25-19','wood',7)
 gallery(['wine','#ffdf81','#371b38'],{
  gildedHinge:()=>at(0,0,1.26,pair(hinge)+rim('M0-23V23','brass',14)+jewel(0,0,10),-20)+shine,
  doorKick:()=>at(3,0,1.05,door,17)+rim('M-54-13L-23-8M-49 14L-28 9','bone',3)+stars([[-21,1,21],[33,-15,7]]),
  ironBalcony:()=>at(0,-9,.82,door)+at(0,12,1.14,rails+at(0,-13,1,beam)+at(0,14,1,beam))+at(0,11,.62,roundShield),
  lanternPost:()=>rim('M-25 40V-22Q-27-36-14-36H24','wood',8)+at(15,4,1.19,lamp,-8)+stars([[40,6,6],[-9,-5,9]]),
  shardFan:()=>repeat(7,i=>at(0,26,1,at(0,-37,.88,crystal(i%2?'ice':'sun')),(i-3)*22))+jewel(0,27,13),
  sunWindow:()=>arch+at(0,-5,.74,sun)+pair(at(39,7,.6,arch))+at(0,36,1.25,beam),
  silverBadge:()=>at(0,2,1.38,seal('metal','ice'),-10)+at(0,-6,.62,coin('metal'))+shine,
  coinLadle:()=>at(-16,11,1,e(0,0,25,'brass',3,ink,18)+rim('M19-8L57-37','metal',7),-9)+at(-19,4,.72,coin(),24)+at(3,-27,.37,coin()),
  gildingWheel:()=>at(-12,-1,1,gearRing(0,0,40,'brass')+at(0,0,.81,coin()))+at(24,12,.91,cardStock('sun'),12)+shine,
  velvetRope:()=>rope+rim('M-39-8Q0 41 39-8','ruby',11)+l('M-36-9Q0 34 36-9',ivory,2)+at(0,20,.62,seal('sun','ruby')),
  floorLift:()=>pair(rim('M29-48V27','brass',4))+at(0,26,.88,beam)+at(0,-7,.74,door)+pair(p('M35 2L45-15 54 2H49V21H40V2Z','sun')),
  rooftopStage:()=>at(0,-10,1.14,moon)+drapes+p('M-57 39L-34 19H31L59 39Z','wood')+at(0,7,1.16,spiritNote),
  emptyMug:()=>at(-4,-2,1.34,mug('wood'),-20)+poisonDrop(-38,22,.58,'sun'),
  lastChair:()=>at(0,0,1.18,pair(rim('M15-28V2','wood',7))+p('M-21-26Q0-39 21-26V-11H-21Z','brass')+stool+jewel(0,-22,8),12),
  tavernBard:()=>at(-9,0,1.28,strings,-16)+at(27,-8,1,spiritNote,13)+stars([[-35,-22,7],[20,24,11]])
 })

 const dial=gearRing(0,0,32,'sun',12)+wheel(12,0,0,l('M0-19V-16',ivory,2))
 const spark=wheel(6,0,0,p('M-4-10L0-28 4-10 0-4Z','ice',1.8))+e(0,0,8,'wisp')
 const candle=p('M-13-2H12V31H-13Z','mist')+e(0,30,25,'brass',3,ink,6)+rim('M0-9V0','wood',3)+at(0,-20,.64,looseFlame('wisp'))
 const hourglass=p('M-20-27H20L6 0 20 27H-20L-6 0Z','ice')+p('M-13-17H13L0 0Z M-15 24L0 11 15 24Z','sun',1.5)+rim('M-22-28H22M-22 28H22','brass',7)
 const boot=p('M-16-29H13L8 4 25 12 28 25H-17L-20 14-13 0Z','cloth',3)+rim('M-19 22H27M-17-23H13','sun',5)+jewel(-4,-5,8,'ice')
 const carriage=p('M-37-10H23L40 12H-37Z','blue')+p('M-37-25H-6V-7H-37Z','brass')+rim('M-41-26H-3M14-10V-27','metal',8)+p('M-30-21H-15V-11H-30Z','ice')+repeat(3,i=>gearRing(-24+i*24,15,12,'sun',7))
 const puddle=c=>e(0,23,48,c,3,ink,13)+e(0,21,32,'none',2,ivory,8)+e(0,21,16,'none',2,ivory,4)
 gallery(['blue','#b1ffff','#261941'],{
  frostSpark:()=>puddle('ice')+at(1,-9,1.24,spark,17)+stars([[-34,2,8],[29,-18,6]]),
  blueFuse:()=>at(-14,12,1.2,nautical.ball)+rim('M-9-9Q2-36 11-22T34-23','blue',6)+bolt(32,-19,.93,21)+shine,
  flashDance:()=>pair(at(24,5,1.14,spark,9))+bolt(0,-6,1.38,-9)+at(-2,-4,.64,orbitArrow,-46),
  paperComet:()=>cometBits('ice')+p('M-47-10L43-34-5 27-16 5Z','bone')+p('M-16 5L43-34-3 7-12 29Z','mist')+l('M-47 20L-24 10M-34 34L-20 23',ivory,3),
  coalDial:()=>at(-2,-2,1.14,dial)+e(-3,0,20,'black')+rim('M-4 13L0-1 13-14','ice',3)+at(28,12,.79,fire),
  ghostCandle:()=>at(0,-1,1.2,candle)+pair(at(32,8,.6,looseFlame('violet'),22))+shine,
  lostMinute:()=>at(-8,1,1.2,clockFace,-31)+p('M-8 1L0-40 29-20Z','night')+at(26,-15,.55,hourglass,32),
  lateTrain:()=>at(0,0,1.2,carriage,-7)+repeat(3,i=>e(12-i*13,-37-i*2,4+i,'mist',1.8))+rim('M-42 38L50 27','bone',3),
  clockGarden:()=>at(0,1,.95,rootTree)+repeat(3,i=>at(29*(i-1),i===1?-20:-6,.49,clockFace,i*33))+at(0,19,.49,feather('mint')),
  rainGlass:()=>at(0,1,1.01,arch)+poisonDrop(0,8,1.15,'blue')+pair(poisonDrop(36,-8,.75,'ice')),
  thunderStep:()=>at(0,6,1.24,boot,24)+pair(bolt(33,-15,.88,18))+stars([[-31,27,12],[18,26,8]]),
  lightningRod:()=>rim('M0 39V-29M-20 37H20','brass',8)+pair(bolt(21,-12,1,-57))+gearRing(0,19,14,'metal')+e(0,-20,10,'ice'),
  glassSecond:()=>cometBits('wisp')+at(-1,1,1.15,hourglass,-26)+jewel(1,2,8,'ruby'),
  twinSundial:()=>pair(at(22,4,.93,dial,14)+p('M19-22L37 11 10 5Z','metal')+l('M22-15L10 6',ivory,3))+stars([[0,-24,8]]),
  brokenHour:()=>at(-4,1,1.3,dial)+rim('M1-36L-7-13 6 3-4 22 3 35','ice',3)+jewel(0,1,9,'violet')+cometBits('sun')
 })

 const leaf=(x,y,r=1,angle=0,c='acid')=>at(x,y,r,p('M0 17Q-24-11 0-23Q25-8 0 17Z',c)+l('M0 13V-13M0 2L8-6',ivory,2),angle)
 const grass=pair(repeat(4,i=>leaf(7+i*10,24-i*4,.7,i*17+10,i%2?'pine':'acid')))
 const swirl=rim('M-28 25Q-46-9-24-20C-4-32 31-23 27-4S-13 22-13-1Q-11-12 3-6','mint',5)
 const saw=wheel(14,0,0,p('M-7-21L-9-34 7-25 9-17Z','metal',2))+e(0,0,23,'metal')+e(0,0,16,'night')
 const mushroom=(x,y,z,rot)=>at(x,y,z,p('M-4-3L-9 22H9L5-3Z','bone')+p('M-22 0Q-7-37 14-16L23 0Q0 7-22 0Z','acid')+e(-5,-10,5,'bone',1.5)+e(9,-5,3,'bone',1),rot)
 const teeth=pair(repeat(3,i=>p('M'+i*10+' 0l6 13 4-13Z','bone',1.8)))
 const blade=at(0,2,1.52,sword,44)
 const veins=pair(l('M3 15L12-1 30-7M12-1L11-20 1-25M11-10L22-24',gold,3))
 gallery(['leaf','#e1ff69','#172952'],{
  mossRuby:()=>at(0,-5,1.35,crystal('ruby'))+grass+stars([[13,-24,12],[-28,-11,5]]),
  ivyDart:()=>at(0,-1,1,rim('M-33 31L24-22','brass',5)+p('M8-28L42-36 32-2 23-19Z','acid')+at(-25,20,.68,feather('pine')))+vine(-4,3,.65,36),
  bogQueen:()=>pair(vine(28,5,.9,24))+at(0,10,1.13,skull)+at(0,-20,1.1,crown)+jewel(1,-22,7,'acid'),
  scarletSap:()=>leaf(-16,1,1.72,-43,'mint')+poisonDrop(15,9,1.84,'ruby')+poisonDrop(31,-22,.52,'red'),
  rubyChisel:()=>at(-16,15,.97,crystal('ruby'),-72)+at(20,-15,1,p('M-8 0H8L5 27-6 34Z','metal')+rim('M0-27V3','wood',19)+rim('M-11 0H11','sun'),44)+stars([[-6,3,14]]),
  veinHeart:()=>at(0,1,1.55,heart())+at(0,3,1,veins)+jewel(0,1,11,'sun')+cometBits('ruby'),
  thornCup:()=>at(-3,0,1.2,mug('leaf'),13)+at(-3,-8,1.07,briarTail,-22)+poisonDrop(9,-25,.82),
  rootSaw:()=>at(0,1,1.25,saw)+at(0,-1,.88,briarTail,-30)+jewel(0,0,10,'acid'),
  hedgeMaze:()=>at(0,0,1,rim('M-12 35H-42V-32H42V31H4V3H26V-16H-5V-32M-42 9H-24V-13M-24 9H-10','acid',9),-8)+jewel(2,1,8),
  rustVial:()=>gearRing(-20,5,21,'brass')+at(6,0,1.63,glassTube('red'),23)+repeat(4,i=>e(22+i*5,31-i*6,2+i%3,'brass',1.2)),
  spiralStill:()=>at(1,14,.74,copperPot)+rim('M0 0V-28Q30-43 39-18V5','brass',5)+at(-15,-12,.93,swirl)+poisonDrop(39,12,.56),
  acidFountain:()=>pair(rim('M0 12Q18-50 37-3','mint',5)+poisonDrop(37,6,.58))+rim('M0 24V-28','acid',8)+poisonDrop(0,-33,.6)+p('M-39 14Q0 60 39 14Z','metal')+e(0,15,39,'acid',3,ink,7),
  bitterLime:()=>p('M-46 17L-20-20-6-15 12-36 47 15 13 32-22 31Z','mist')+p('M-12 6L10-28 12 4 38 14 10 23Z','bone',1.5)+poisonDrop(-22,3,1)+poisonDrop(13,15,.63),
  saltDagger:()=>pair(at(25,6,1,crystal('mist'),30))+blade+shine,
  ironMold:()=>gearRing(0,9,34,'metal')+mushroom(-23,6,.91,-23)+mushroom(25,8,.93,18)+mushroom(0,-11,1.2,5)+stars([[-34,-22,6],[24,-25,8]])
 })

 const nut=p('M-13-25H13L28 0 13 25H-13L-28 0Z','metal',3)+e(0,0,13,'brass')+e(0,0,8,'night')+l('M-11-20H10L21-2',ivory,3)
 const core=c=>gearRing(0,0,24,'metal',8)+e(0,0,14,c)+stars([[0,-1,11]])
 const magnet=p('M-29-24H-11V3Q0 23 11 3V-24H29V4C29 47-29 47-29 4Z','red',3)+pair(p('M10-28H30V-13H10Z','metal'))
 const piston=at(0,0,1,p('M-9-24H9V16H-9Z','metal')+rim('M-10-19H10M-10-8H10','brass',6)+rim('M0 11V33','bone',5))
 const box=p('M-39-5H39L33 27H-33Z','wood',3)+rim('M-39-4H39','metal',7)+pair(l('M24 7V22',gold,3))
 const spear=rim('M0 44V-19','wood',6)+p('M-14-14L0-46 14-14 0-4Z','metal')+jewel(0,-16,7,'ice')
 const wasp=pair(p('M0-5Q28-38 30-13Q27 0 5 5Z','ice',2.4))+p('M-11 6L0 28 11 6Z','sun')+l('M-7 12H7',ink,4)+at(0,0,.68,droneBadge('ruby'))
 gallery(['night','#ffc758','#583044'],{
  wingNut:()=>at(0,2,1.04,wings('sun'))+at(0,0,1.2,nut,21)+shine,
  watchEye:()=>pair(rim('M43 6L28 26 15 21','brass',9))+rim('M-34-6Q0-50 36-8','sun',7)+lensEye(0,2,1.56)+stars([[10,-9,10]]),
  dockingRing:()=>gearRing(-5,0,42,'metal',8)+pair(at(35,-2,.59,piston,90))+at(1,4,1.12,droneBadge('wisp'),-12),
  dualCore:()=>at(-23,3,1.12,core('ruby'))+at(23,-3,1.12,core('ice'))+bolt(0,-5,.92),
  steelFork:()=>at(0,0,1,rim('M0 36V3M-15-30V-8Q-15 6 0 6T15-8V-30M0-30V2','metal',8)+jewel(0,9,9),-24)+pair(bolt(33,-8,.73,22)),
  polarGate:()=>at(0,-3,1.24,magnet,180)+bolt(0,6,1,-11)+pair(rim('M21 33H45','brass',6)),
  copperWire:()=>repeat(5,i=>e(i*9-19,-3,13,'none',5,'brass',26))+rim('M31 0H47L53-14M-30-10L-49-16V8','sun',4)+bolt(-4,1,1.28,27),
  arcSaw:()=>at(-9,0,1.18,saw)+bolt(-10,1,1.17,-10)+at(15,3,.86,orbitArrow,90),
  midnightRotor:()=>at(0,2,1.04,wheel(5,0,0,p('M-7 0L-16-29 0-42 6-7Z','blue')+l('M0-9L-4-32','ice',3)))+at(0,0,.47,moon)+shine,
  scrapBin:()=>at(-18,-11,.82,nut,-18)+at(7,-14,.78,piston,17)+gearRing(24,-7,19,'brass')+box+at(0,11,.48,droneBadge()),
  redTongs:()=>at(-6,0,1,pair(rim('M18 37L-9-9Q-19-24-9-31','red',7))+e(0,5,6,'sun')+jewel(0,-23,10,'sun'),-24)+cometBits('red'),
  beltForge:()=>rim('M-40 24H40','metal',21)+repeat(5,i=>gearRing(i*19-38,24,10,'brass',7))+at(0,-12,.94,fire)+pair(at(32,-12,.66,piston,20)),
  tinWasp:()=>at(0,-2,1.52,wasp,-19)+rim('M-41 28L-19 18M-50 16L-37 11','ice',2),
  swarmSpear:()=>at(0,-2,1.26,spear,54)+repeat(3,i=>at(28*i-38,-21+i*20,.44,wasp,9)),
  sandEngine:()=>pair(at(29,0,.92,piston,17))+at(0,0,1.12,hourglass)+gearRing(0,3,12,'sun',8)+repeat(5,i=>e(i*5-10,23-i%2*4,2,gold,0))
 })

 const reeds=pair(at(42,5,.9,rim('M0 25V-19','pine',4)+rim('M0-12V-27','brass',7),16))
 const pad=e(0,0,18,'wisp',2.4,ink,14)+pair(e(15,-13,7,'wisp')+e(6,-22,7,'wisp'))
 const fir=p('M-6 34V15H6V34Z','wood')+p('M0-36L17-10H11L25 10H16L31 24H-31L-16 10H-25L-12-10H-19Z','pine')+l('M-9-18L0-33 12-13M-18 5L-9-7','mint',3)
 const fang=p('M-12-23Q-6 4-25 34Q8 25 14-22Z','bone',3)+rim('M-14-21H16','sun',7)+l('M-6-12Q-5 5-12 13',ivory,3)
 const beast=c=>pair(e(20,-19,10,c)+e(20,-19,5,'bone',1.8))+
  p('M-28-2Q-22-29 0-23Q23-27 28-2L23 18 2 28-20 21Z',c,3)+
  pair(e(12,-4,4,ink,0)+l('M7-10L17-14',ivory,2.4))+e(0,10,16,'bone',2.4,ink,11)+p('M-7 6Q0 3 7 6L0 13Z','black',1.6)+l('M0 13V16')
 const gaze=(x,y,n,c)=>at(x,y,n,p('M-23 0Q-3-22 23 0Q5 23-23 0Z',c)+e(0,1,4,ink,0,ink,9)+e(4,-4,3,ivory,0))
 const wave=c=>p('M-51 26C-14 3-13-30 20-30Q45-33 44-7Q13-23 13 8Q16 26 54 28L42 37H-52Z',c,3)+l('M-27 24Q4 6 6-14M-14 32Q8 23 3 8',ivory,2.7)
 const stone=p('M-32 31L-25-14-4-38 26-18 34 31Z','smoke',3)+l('M-24 13L-12-5-3-29M25 14L18-14',ivory,2)+jewel(2,5,13,'violet')
 gallery(['pine','#8bffcc','#291840'],{
  lakeBells:()=>puddle('blue')+pair(at(19,-9,.82,bell,24))+reeds+stars([[0,-28,8],[32,5,6]]),
  smokePaw:()=>at(5,3,1.3,looseFlame('violet'),31)+at(-3,6,1.16,pad,-20)+song('wisp'),
  pineChoir:()=>at(0,2,1.08,moon)+fan(fir,.84)+pair(at(30,-23,.63,spiritNote,11)),
  frogHorn:()=>reeds+at(2,8,1.25,hunterHorn,-23)+pair(e(11,-15,11,'acid')+e(12,-16,5,ink,1)+e(15,-19,2,ivory,0)),
  moonPool:()=>puddle('wisp')+at(0,-12,1.14,moon)+pair(leaf(32,14,.67,73,'leaf'))+stars([[-18,-35,7],[12,-17,8]]),
  springFlood:()=>at(-23,-10,.93,fir,-23)+wave('blue')+at(22,-12,.51,leaf(0,0,1,55))+cometBits('ice'),
  goldWhistle:()=>at(-6,4,1.26,e(-10,1,19,'brass')+p('M-13 18Q-43 5-16-18H32V-3H9Q11 19-13 18Z','sun')+e(-12,1,9,'brass')+l('M5-15H15',ink,4),9)+at(36,-15,.64,spiritNote,32)+shine,
  swiftFang:()=>tornado+at(3,-2,1.28,fang,24)+at(-18,-5,.74,fang,26)+stars([[28,-23,10]]),
  bearKing:()=>at(0,6,1.26,beast('wood'))+at(0,-26,.85,crown)+shine,
  buriedRing:()=>e(-2,1,28,'none',15,ink)+e(-2,1,28,'none',9,'sun')+jewel(0,-24,14,'wisp')+grass,
  silverPelt:()=>at(0,10,1.14,p('M-40 20L-24-25 0-14 26-26 39 22 17 10 0 31-20 10Z','mist')+l('M-31 6L-23-9M19-8L28 5',ivory,3))+at(0,-9,1,beast('metal')),
  manyEyes:()=>pair(gaze(27,-19,.72,'mint')+gaze(41,1,.6,'ice')+gaze(24,22,.86,'sun'))+gaze(0,0,1.27,'ruby')+stars([[0,-28,8],[0,29,6]]),
  ravenStone:()=>at(-8,6,.98,stone)+at(12,-5,1.3,feather('night'),-18)+jewel(17,-9,7,'ice')+stars([[-21,-30,6],[33,12,10]]),
  duskBow:()=>at(0,0,1,rim('M-32-37C29-37 34 30-32 37','wood',8)+l('M-32-37L-44 0-32 37',ivory)+at(1,1,1.1,spear,90),-18)+jewel(15,-4,8,'violet'),
  hollowTree:()=>rootTree+e(0,5,15,'night',3,ink,22)+pair(e(6,0,3,'sun',0))+at(34,-23,.54,moon)
 })

 const {gun,chart,hook,keg,sea,compass,ball,planks,sabre,anchor,links,wick}=nautical
 const bag=c=>p('M-9-15L-20-32 0-26 20-34 10-15Q45 21 17 28H-16Q-41 17-9-15Z',c,3)+
  rim('M-13-13H14','sun',5)+l('M-5-9Q-19 0-19 14',ivory,3)
 const plankRoad=repeat(6,i=>at(i*15-38,10-(i-2.5)**2*2,.88,p('M-7-8H7V12H-7Z','wood')+e(0,-3,2,'brass',1),15-i*6))
 const flag=c=>rim('M-20 34V-32','brass',5)+p('M-20-27Q2-39 35-20L24-7 35 6Q-4-2-20 8Z',c)+e(-20,-33,5,'sun')
 const cannon=at(0,0,1.26,gun,-18)+gearRing(-7,15,12,'brass',8)
 const boat=p('M-49 5L-9 13 48 2 25 29H-23Z','wood')+l('M-28 15L-6 20 30 12',gold,3)
 gallery(['blue','#ffda7c','#0a254e'],{
  gunPurse:()=>at(-14,7,.98,bag('red'),-9)+at(-14,12,.54,coin())+at(18,-12,.92,gun,-24)+at(29,18,.68,ball),
  paidBoarding:()=>at(-8,5,1.22,planks,-31)+at(21,3,.99,coin('sun'),12)+at(-29,-18,.61,hook,-7),
  spiceRoute:()=>at(-7,-3,1.39,chart,-9)+at(-26,12,.66,bag('ruby'))+at(24,9,.81,compass)+stars([[-1,-13,10],[34,-24,7]]),
  ironHook:()=>at(-26,-13,.71,links,-34)+at(0,5,1.54,hook,19)+at(27,-5,.74,ball)+at(29,-3,.72,wick),
  sternGun:()=>at(-5,5,1.15,cannon)+at(-35,14,.62,keg)+stars([[40,-12,15],[50,3,7]]),
  thunderDeck:()=>boat+pair(at(24,-7,.88,gun,-24))+bolt(0,-19,1.2,12)+at(0,9,.64,sea),
  barrelHook:()=>at(-14,7,1.29,keg,-13)+at(20,0,1.31,hook,23)+rim('M35-36L28-20','wood',6),
  boardingStep:()=>at(0,23,1.1,planks,5)+at(1,-8,1.08,boot,29)+at(29,-11,.86,sabre,56)+stars([[-27,28,12]]),
  ropeBridge:()=>pair(rim('M44-31V19','wood',7))+rim('M-44-28Q0 4 44-28','bone',4)+repeat(4,i=>l('M'+(i*22-33)+' -14v24','bone',2))+plankRoad,
  darkPennant:()=>at(1,0,1.17,flag('night'),-14)+at(3,-14,.56,skull,-6)+at(-26,22,.62,anchor),
  kegShield:()=>pair(at(31,-3,.9,keg,22))+at(0,2,1.12,roundShield)+at(0,3,.51,anchor,-15),
  floatingFort:()=>boat+pair(p('M7 10V-27H16V-21H23V-27H32V7Z','metal')+e(20,-6,5,'night'))+at(2,-24,.72,flag('red'))+at(0,9,1,sea),
  coinSkull:()=>at(0,0,1.55,coin('brass'))+at(0,1,1.16,skull,-12)+jewel(0,-9,6,'ruby')+shine,
  squidKnife:()=>pair(rim('M0 9Q14 31 36 13C59-29 8-8 28 1','violet',7))+at(0,-3,.89,sabre,-27)+gaze(0,6,.63,'ice'),
  seaCourt:()=>at(0,3,1.1,anchor)+at(0,-23,.93,crown)+pair(at(32,1,.73,sabre,17))+at(0,9,.88,sea)
 })
 const peak=p('M-42 32L-4-36 11-27 44 32Z','smoke',3)+p('M-19-9L-4-36 11-27 22-4 3-13-1 0-9-15Z','mist')+l('M-2 12L9 32M-21 25L-12 8','metal',3)
 const brooch=c=>e(0,0,15,'brass')+wheel(8,0,0,e(0,-14,3,'sun',1.8))+jewel(0,0,11,c)
 const gust=pair(l('M-7 11Q29 19 43 2C54-12 33-14 36-4','mist',3))
 const cliff=p('M-57 39V-29L9-35 3-17-10-10-17 20-29 39Z','smoke')+l('M-55-19L-5-26M-33-4L-45 21','metal',4)
 gallery(['wine','#ffbd5b','#491936'],{
  throatBell:()=>at(0,-12,.94,drakePup('ruby'))+rim('M-24 0Q0 24 24 0','sun',4)+at(0,21,.81,bell,-10)+at(0,19,.78,song('sun')),
  peakEcho:()=>at(0,-8,1,song('ice'))+at(0,0,1.14,peak)+at(26,3,.53,drakePup('ice')),
  mountainSong:()=>at(0,-5,1.15,sun)+pair(at(25,11,.8,peak))+at(0,5,1.09,peak)+at(-2,-5,.88,spiritNote,-8)+stars([[-22,-22,9],[26,-26,7]]),
  coalVeil:()=>at(0,-5,1.15,drakePup('smoke'))+pair(at(4,26,.84,drakeWing('night'),-14))+gaze(0,0,.95,'sun')+at(0,32,.48,fire),
  crosswind:()=>at(-35,14,1.08,drakeWing('ice'),3)+at(-8,-5,1.1,gust,-22)+at(7,22,.94,gust,-22)+at(-25,-8,.71,feather,18),
  scaleStorm:()=>at(0,0,1.14,tornado)+repeat(5,i=>at(0,0,1,at(0,-31,.4,scales(i%2?'ice':'ruby'),25),i*72))+jewel(0,0,12,'sun'),
  ashCradle:()=>at(0,1,1.2,looseFlame)+at(0,0,.91,egg,19)+nest+pair(at(35,-7,.45,fire,18)),
  emberJaw:()=>e(0,2,37,'red',4,ink,36)+e(0,2,30,'night')+at(0,-18,.93,teeth)+at(0,22,.9,teeth,180)+at(0,4,.85,fire),
  lavaRiver:()=>pair(at(30,-8,.87,peak))+p('M-5-26Q38-6 7 11Q-6 16 26 41H-31Q-45 14-14 5Q17-4-5-26Z','red')+l('M-2-11Q11 2-7 9T-9 37','sun',6)+pair(at(38,17,.62,fire)),
  rubyShell:()=>at(0,0,1.08,scales('ruby'))+at(0,-3,.72,egg,-17)+l('M-20 1L-7-7 2 7 21-7',ink,4)+shine,
  goldSpur:()=>at(-4,-2,1.18,boot,23)+at(-26,-2,.8,spark)+gearRing(-26,-2,14,'sun',8)+jewel(-26,-2,7)+at(29,13,.5,talons,26),
  broochNest:()=>pair(at(29,2,.95,brooch('ice'),16))+at(0,-5,1.32,brooch('ruby'))+nest+at(0,27,.56,brooch('mint')),
  rubyHorn:()=>at(1,2,1.37,hunterHorn,-23)+at(-6,7,1.02,brooch('ruby'))+pair(jewel(37,-16,9))+stars([[-43,7,7],[30,-28,8]]),
  cliffSpear:()=>cliff+at(11,0,1.2,spear,216)+at(17,-19,.68,drakeWing('red'),23)+stars([[-22,36,9],[41,-15,6]]),
  wingStorm:()=>pair(at(0,7,1,drakeWing('red')))+at(0,0,1.23,drakePup('red'))+at(0,15,.98,gust)+at(0,1,.65,talons,-16)
 })
 const pocket=c=>p('M-31-17H31L27 20 0 34-27 20Z',c,3)+rim('M-33-14H33','brass',5)+l('M-21-3V15L0 25 21 15V-3','bone',2)
 const star=p('M0-38L11-13 39-12 17 7 25 34 0 19-25 34-17 7-39-12-11-13Z','sun',3)+l('M0-24V0L21-7M0 0L-15 17',ivory,3)
 const token=c=>wheel(12,0,0,e(0,-30,6,'brass'))+e(0,0,30,c,3)+e(0,0,23,'none',2,gold)
 const glove=p('M-21 35L-25 6-37-4Q-42-17-25-10L-21-25-13-31 13-27 23-19 18 10 12 35Z','wood',3)+rim('M-20 22H16','sun',6)+l('M-16-23L-18-6M-5-26L-6-9M6-23L6-8','bone',2)
 const log=at(0,2,1,p('M-33-14H31V15H-33Z','wood')+l('M-25-6H9M5 6H21','sun',2)+e(-30,0,10,'brass',3,ink,15)+e(-31,0,4,'none',2,ink,8),-17)
 const mallet=at(0,-4,1,rim('M-35 20H19','wood',9)+p('M-43-4H-20V34H-43Z','wood')+rim('M-46-5H-17M-46 33H-17','sun',6),24)
 gallery(['pine','#ffda85','#19283a'],{
  mintTea:()=>at(-3,6,1.04,mug('leaf'))+leaf(-12,-19,.82,-42,'mint')+leaf(5,-23,.9,18)+leaf(28,18,.75,55,'mint'),
  looseChange:()=>at(9,-17,.94,coin(),18)+at(-16,-11,.7,coin('brass'))+at(2,7,1,pocket('wine'),7)+at(-32,21,.57,coin())+shine,
  coatPin:()=>pair(p('M1-30L36-35 55 37 2 29Z','red')+l('M3-5L34 24M2 5L14 25','wine',4))+rim('M-31 21L33-24','bone',5)+at(0,-2,1.46,brooch('mint')),
  dryLog:()=>at(0,13,.88,log,29)+log+at(-1,-16,.84,fire)+stars([[25,-23,8],[-29,-15,7]]),
  potionHolster:()=>fan(glassTube('mint'),.92)+at(0,15,1.2,beam,9)+repeat(3,i=>at((i-1)*25,10+(i-1)*4,.65,hinge,95)),
  backPocket:()=>at(0,-10,.83,cardStock('red'),-25)+at(15,-13,.97,cardStock('ice'),19)+at(-4,4,1.06,pocket('blue'),-9)+jewel(-3,5,8),
  thornGlove:()=>at(4,0,1.08,glove,12)+at(6,-15,.94,teeth,192)+at(2,8,.7,briarTail,-18)+jewel(-1,18,8,'mint'),
  brassToken:()=>token('brass')+at(0,-1,.74,mug('sun'))+stars([[-31,-21,10],[34,19,8]]),
  mirrorKnife:()=>at(-12,0,.93,mirror,-18)+at(8,1,1.13,blade,4)+at(-12,-5,.57,sword,-30)+shine,
  smokeScreen:()=>repeat(6,i=>e(-37+15*i,i%2?7:-10,18,'smoke',2.4))+at(2,8,.96,gust,11)+gaze(-12,-8,.77,'mint')+at(20,19,.84,bag('smoke')),
  deepPockets:()=>pair(at(17,0,.95,pocket('night'),23))+at(0,-15,.86,bag('brass'))+at(0,17,.87,pocket('violet'))+at(1,12,.54,coin()),
  bellRope:()=>rim('M0-45V-23Q17-14 9 2Q-8 26 11 38','brass',6)+at(-12,-6,1.23,bell,21)+at(28,9,.72,spiritNote,11)+at(11,34,.36,core('ruby')),
  grandAuction:()=>at(5,28,.93,openBook)+at(16,3,1.05,mallet,18)+at(26,-17,.71,coin())+stars([[-30,17,14],[-36,1,9]]),
  luckyStar:()=>token('night')+at(0,0,1.05,star,8)+jewel(1,0,10,'mint')+shine
 })
}
