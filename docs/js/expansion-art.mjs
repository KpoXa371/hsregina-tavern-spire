// Карты v5.8 используют палитру и детали из основной мастерской. Координаты относительно центра карты.
export function expansionArt({
 gallery,p,l,e,at,pair,repeat,wheel,stars,jewel,gearRing,bolt,ink,ivory,gold,
 crown,fire,coin,feather,heart,moon,sun,crystal,bell,mirror,skull,clockFace,tornado,fan,ticket,fog,
 cap,droneBadge,seal,looseFlame,cardStock,wings,cometBits,orbitArrow,glassTube,poisonDrop,cauldron,
 copperPot,spiritNote,hunterKnife,nautical,hunterHorn,huntAntlers,drakeWing,drakePup,scales,egg,song,nest
}){
 const shine=stars([[-34,-16,8],[33,12,10],[-24,22,4]])
 const rod=(d,c='sun',w=6)=>l(d,ink,w+4)+l(d,c,w)
 const bar=p('M-42-9H42V9H-42Z','wood')+l('M-38-4H35',gold)+pair(p('M25-12H34V12H25Z','metal')+e(29,0,2,ink,0))
 const table=pair(p('M9 0H19L25 22H13Z','wood'))+e(0,-2,32,'wood',3,ink,11)+e(0,-7,31,'brass',2,ink,9)
 const goblet=p('M-17-24H17Q19-5 4 2V17L15 22H-15L-4 17V2Q-19-4-17-24Z','sun')+e(0,-23,17,'ruby',2,ink,5)+jewel(0,-10,7)
 const latch=bar+e(-9,0,6,'brass')+rod('M-9 0H16V12')
 const hammer=rod('M0-19V36','wood',10)+p('M-30-30H27V-6H-30L-25-18Z','metal')+p('M-10-33H8V-3H-10Z','sun')+jewel(0,-18,8)
 const coat=c=>p('M-17-23L-6-29Q0-17 6-29L17-23L13-6L28 25Q0 34-28 25L-13-6Z',c)+l('M-14-6Q0-1 14-6M-16 20L-9 7M14 20L10 6',ivory,3)
 const fiddle=e(0,8,15,'brass')+e(0,23,19,'wood')+rod('M0 25V-35','night')+l('M-12 17Q-5 13-9 8M9 17Q5 13 9 8',gold,2.4)
 gallery(['wine','#ffda7e','#41183e'],{
  latchBell:()=>at(-4,-7,1.25,latch,-12)+at(21,17,.83,bell,-24),
  hearthBrace:()=>fan(fire,.91)+at(0,15,1,repeat(7,i=>rod('M'+(-36+12*i)+'-19v38','metal',3))+at(0,9,1,bar)),
  plankRam:()=>tornado+at(2,-1,1.34,bar+at(39,0,.6,crown,90),-28),
  sunLadle:()=>sun+at(-3,6,1,rod('M-27 12L37-30','brass',8)+e(-23,11,23,'sun',3,ink,16)+e(-23,6,20,'red',2,ink,10),9)+shine,
  prismGuard:()=>pair(p('M15 31V-21L43-36V21Z','wood')+e(26,3,4,'sun'))+at(0,0,1.44,crystal('ice'))+shine,
  splinterCrown:()=>cometBits('ice')+at(0,3,1.37,crown)+at(0,2,.56,crystal('violet')),
  mintWax:()=>at(-12,1,1.28,cardStock('bone'),-28)+at(19,5,1.19,seal('red','sun'),18)+at(22,0,.46,coin()),
  goldApron:()=>at(0,-2,1.37,coat('sun'),12)+at(-3,12,.54,coin('brass'))+shine,
  mintHammer:()=>at(-14,18,1,coin())+at(6,-6,1.05,hammer,36)+stars([[-32,2,14],[12,17,7]]),
  newTables:()=>at(-23,-10,.93,table,-6)+at(17,11,1.25,table,6)+at(14,-12,.57,goblet),
  towerToast:()=>pair(p('M10 40V3L20 12V-9L31 1V-19H44V40Z','night'))+at(1,-5,1.43,goblet,19)+shine,
  galaFloor:()=>pair(p('M0 40L42-9 65 40Z','bone')+p('M15 40L42-9 42 40Z','night'))+rod('M0-45V-23')+at(0,-10,1.16,crown,180)+shine,
  busker:()=>at(-4,-3,1,fiddle,28)+rod('M-38-19L31 21','bone',3)+at(35,-15,.64,spiritNote,13),
  kettleDrum:()=>at(-1,5,1.4,copperPot,-14)+rod('M31-34L4-12','bone')+stars([[5,-16,14],[-37,-22,8]]),
  hallPatron:()=>pair(p('M8-47H51L31-6 44 31 18 42 23-5Z','red'))+at(0,12,1,coat('night'))+at(0,-16,.97,crown,-7)
 })
 const flash=bolt(0,0,1.43,14)
 const wire=d=>rod(d,'wisp',3.3)
 const split=pair(at(22,-5,.93,bell,27))
 const sand=p('M-17-23H17L4 0 17 23H-17L-4 0Z','ice')+p('M-12 19L0 6 13 19ZM-7-10H7L0 1Z','sun',1)+rod('M-21-26H21M-21 26H21','brass')
 gallery(['blue','#b5ffff','#271951'],{
  sparkGuard:()=>pair(rod('M-14-17H-39V20','metal',10))+flash+stars([[-11,-18,12],[13,-16,6]]),
  groundWire:()=>wire('M-52-28Q-12 24 11-21C22-45 47 11 2 14')+rod('M2-4V21M-25 21H28M-14 30H18M-5 39H8','metal',4),
  quicksilver:()=>at(0,3,1,tornado,9)+at(9,-6,1.32,feather('metal'),-11)+repeat(4,i=>e(-41+9*i,3-4*i,2+i,'ice',1)),
  ashSlip:()=>at(0,-1,1.38,ticket,-19)+at(-26,12,.84,looseFlame('violet'),-15)+cometBits('mist'),
  smokeHour:()=>at(9,-8,1.25,clockFace,33)+at(-7,17,.77,fog('smoke')),
  cinderQuill:()=>at(-18,10,.94,fire,-14)+at(6,-3,1.4,feather('night'))+stars([[-4,-3,7],[31,-28,8]]),
  brassPendulum:()=>at(18,-13,.8,clockFace)+rod('M20-17L-14 17','brass')+at(-17,18,1,coin())+l('M-44 20Q-11 60 39 19',ivory,3),
  splitBell:()=>split+flash+pair(l('M36 9L55 19M30 18L41 32',ivory,3)),
  tomorrowLock:()=>e(0,-13,22,'none',9,gold)+p('M-32-7H32V30H-32Z','brass')+at(0,10,.63,clockFace)+jewel(0,9,7,'violet'),
  stormVane:()=>rod('M0-31V37M-37-8H39','brass')+p('M47-9L27-22V3ZM-28-9L-45-24V4Z','sun')+bolt(3,-9,1.03,-5)+at(0,27,.56,fog('blue')),
  boltPocket:()=>pair(bolt(19,-13,1.26,27))+p('M-33-4H33L28 24 0 38-28 24Z','cloth')+l('M-27 3H27L22 19 0 31-22 19Z',gold)+jewel(0,14,9,'ice'),
  rainWheel:()=>wheel(7,0,0,poisonDrop(0,-31,.58,'ice'))+gearRing(0,0,24,'metal')+bolt(0,-1,.88),
  mirrorLatch:()=>pair(at(21,-3,1.2,mirror,12))+at(0,8,.95,latch,-8),
  sandTwins:()=>at(-18,-5,.96,sand,-16)+at(19,6,1.09,sand,12)+shine,
  echoStorm:()=>orbitArrow+at(-16,-8,.9,flash,-15)+at(15,9,.86,flash,165)+shine
 })
 const leaf=c=>p('M0 32Q-35 5-16-16L-12-5 0-33 10-10 18-21Q32 6 0 32Z',c)+l('M0 27V-19M0 9L-11-3M0 16L13-2',ivory,2.3)
 const spores=repeat(8,i=>e(i*12-42,i%2?25-i:-22+i,i%3+3,'acid',1.7))
 const drill=p('M-15-26H15L2 36Z','metal')+l('M-13-17L12-23M-11-5L10-10M-7 7L7 3M-4 17L4 15',ink,4)+rod('M-19-27H19','brass',8)
 const hook=p('M-8-35H5V9Q9 30 23 10L13 7 28-8Q39 29 9 31Q-11 29-8 9Z','metal')+l('M-3-24V10Q-1 28 16 24',ivory,2.6)
 const briars=wheel(9,0,0,p('M-8-20L-3-40 4-21Z','leaf'))
 gallery(['leaf','#deff6e','#142446'],{
  sourCloud:()=>at(0,-2,.89,fog('acid'))+at(-6,-1,.86,skull,12)+pair(poisonDrop(36,24,.75)),
  moldArrow:()=>at(-3,2,1,rod('M0 38V-34','wood')+p('M0-50L18-15 0-23-18-15Z','metal')+at(0,31,.6,leaf('acid')),52)+spores,
  sporeCap:()=>p('M-13 34Q-3 15-7-4H9Q2 19 20 33Z','bone')+p('M-41 4Q-23-55 12-36Q33-29 41 1L11-4 0 5Z','red')+spores,
  garnetLeaf:()=>at(-2,-4,1.24,leaf('ruby'),22)+poisonDrop(20,18,.98,'ruby')+shine,
  heartDrill:()=>at(4,0,1.42,heart())+at(-3,-3,1.13,drill,42),
  cutGlass:()=>fan(crystal('ruby'),.95)+at(0,17,.81,crystal('ice'),78)+shine,
  burdock:()=>briars+e(0,0,23,'ruby')+wheel(6,0,0,p('M-4 0L-10-16 4-9Z','violet'))+jewel(0,0,8,'acid'),
  briarHook:()=>at(0,0,1.28,hook,32)+pair(at(27,4,.64,leaf('leaf'),35))+poisonDrop(-18,22,.58),
  redNettle:()=>rod('M0 39V-27','leaf',4)+pair(repeat(2,i=>at(20,12-21*i,.7,leaf('ruby'),56)))+at(0,-16,.8,leaf('red')),
  lilyVial:()=>pair(at(22,6,.83,leaf('bone'),48))+at(-3,-2,1.28,glassTube('mint'),-16)+spores,
  toothMortar:()=>briars+rod('M-4 7L28-29','bone',13)+p('M-32-5H32Q29 23 13 26L20 33H-20L-13 26Q-28 20-32-5Z','metal')+jewel(0,9,10,'acid'),
  brewerMoon:()=>at(-14,-14,1.13,moon,-32)+at(-1,14,.91,cauldron)+poisonDrop(18,-16,.88,'ice'),
  acidNeedle:()=>at(0,1,1,rod('M0-28V41','metal',3)+at(0,-13,.83,glassTube('acid')),-54)+poisonDrop(32,29,.65),
  copperBark:()=>fan(leaf('brass'),1)+at(-3,5,.81,leaf('leaf'))+jewel(-4,8,11,'acid'),
  vitriol:()=>spores+at(-11,6,1.16,crystal('ice'),-25)+at(17,1,1.14,crystal('wisp'),21)+poisonDrop(0,17,.81,'blue')
 })
 const rocket=p('M-9-10L0-27 9-10V13L16 22 0 17-16 22-9 12Z','metal')+e(0,-5,6,'red')+p('M-5 18L0 34 6 18Z','sun')
 const gate=pair(p('M7-38H44V36H7Z','metal')+repeat(4,i=>at(0,i*17,1,l('M11-34H40L12-22',ink,2.4))))
 const cell=p('M-17-24H17V25H-17Z','wisp')+rod('M-11-26H11M-15 26H15','metal')+bolt(0,0,.7)
 const {compass,planks,gun,keg,hook:gaff,ball,sea,links,chart,chest,wick}=nautical
 const swarm=wheel(6,0,0,at(0,-30,.49,droneBadge('mint')))
 gallery(['night','#ffaa50','#572738'],{
  surveyWing:()=>wings('metal')+at(0,0,1.34,droneBadge('red'),-18)+l('M-18 17L-40 38M4 23V39',gold,3),
  hangerDoor:()=>gate+at(0,-7,.88,droneBadge())+pair(l('M19 11L31 23 19 34',gold,4)),
  rocketRack:()=>at(1,-2,1.07,fan(rocket,.94),26)+at(-24,23,.55,fog('smoke')),
  ironComb:()=>at(0,-5,1.17,repeat(8,i=>at(i*10-35,3,1,p('M-4-10H4V17L0 27-4 17Z','metal')))+at(0,-12,1,bar),-18)+bolt(11,7,1),
  ironCompass:()=>gearRing(0,0,43,'metal',12)+at(0,0,1.15,compass,-14),
  coilYoke:()=>rod('M-28-28V7Q-29 31 0 31Q28 31 28 7V-28','red',17)+pair(rod('M28-31V-20','metal',18))+flash,
  chargePin:()=>at(0,0,1.2,rod('M0-40V-13','sun',7)+glassTube('ice'),51)+at(24,-22,.64,flash),
  powerSeal:()=>gate+at(1,1,1.3,seal('brass','ice'))+bolt(0,-5,.68),
  voltLance:()=>at(0,0,1,rod('M0-32V46','metal',7)+at(0,-23,.96,crystal('wisp')),58)+pair(bolt(32,0,.73,12)),
  slagRake:()=>at(0,0,1,rod('M0-25V43M-27-19H27','wood')+repeat(5,i=>rod('M'+(-24+i*12)+'-20v-17','metal',4)),33)+at(-27,13,.67,fire),
  quenchBath:()=>at(9,-7,.94,hammer,168)+at(0,13,1.25,copperPot)+sea+at(-13,-12,.58,fog('mist')),
  blastKiln:()=>p('M-30 34L-13-41H17L31 34Z','brass')+at(0,10,.89,gearRing(0,0,32,'night'))+at(0,6,.83,fire)+at(0,-32,.63,bar),
  swarmCell:()=>swarm+at(0,0,1,cell,-16),
  brassVeil:()=>pair(repeat(4,i=>at(8+i*12,0,1,rod('M0-34V20','brass',3)+at(0,21-i*4,.42,droneBadge('sun')))))+at(0,-18,1.07,bar),
  dustDrill:()=>swarm+at(0,0,1.19,drill,-48)+at(23,22,.55,fog('smoke'))
 })
 const reed=c=>at(0,0,1,rod('M0-36V36',c,12)+repeat(4,i=>e(0,i*12-18,3,ink,0))+rod('M-7 29H7M-7-29H7','sun',3),34)
 const bone=rod('M-23 0H23','bone',10)+pair(pair(e(25,-5,7,'bone',1.8))+e(25,5,7,'bone',1.8))
 const paw=c=>e(0,8,15,c,2,ink,12)+pair(e(15,-7,6,c,2,ink,8)+e(6,-16,5,c,2,ink,8))
 const wolf=pair(p('M0-15L25-33 21-7 29 4 15 3 0 27Z','mist')+p('M8-7L24-1 0 23Z','night')+l('M5 0L13-6',gold,3))+e(0,14,6,ink,0,ink,4)
 const fir=rod('M0 6V39','wood')+p('M0-39L-21-9-12-11-30 13-21 11-35 27 0 19 35 27 20 9 28 9 10-13 18-9Z','pine')
 gallery(['pine','#b3ffd4','#261946'],{
  boneFlute:()=>song('wisp')+reed('bone')+at(34,-15,.52,spiritNote),
  shadeNest:()=>at(0,-5,1,egg)+wings('night')+nest+pair(e(9,-4,3,'ice',0)),
  funeralSong:()=>pair(at(0,23,1,bone,18))+at(0,-9,1.13,looseFlame('wisp'))+at(28,-20,.68,spiritNote),
  riverReed:()=>at(0,-6,1,reed('leaf'),-17)+pair(at(28,5,.79,leaf('mint'),37))+sea,
  marshTrail:()=>sea+repeat(4,i=>at(-39+i*25,22-i*12,1-i*.11,e(0,0,20,'leaf',2,ink,10)+at(0,-2,.42,paw('bone')),-14)),
  skyPounce:()=>at(21,-13,1.15,moon)+tornado+at(-16,4,1.08,paw('sun'),48),
  oakWhistle:()=>at(0,0,1.43,hunterHorn,31)+at(-28,-9,.85,leaf('leaf'),-46)+at(31,-19,.72,spiritNote),
  hornWall:()=>fan(huntAntlers,.79)+at(0,15,.81,scales('bone')),
  fangWedge:()=>pair(at(28,-8,.87,wolf,19))+at(0,12,1.13,wolf)+jewel(0,5,7,'ice'),
  twinTracks:()=>at(0,0,.91,orbitArrow)+at(-20,-8,.96,paw('mint'),-19)+at(16,12,1.07,paw('sun'),26),
  honeyHive:()=>repeat(5,i=>e(0,i*12-22,20+Math.min(i,4-i)*7,'sun',2.6,ink,12))+e(3,14,10,ink)+poisonDrop(18,25,.75,'brass'),
  dawnHowl:()=>at(0,-11,1.37,sun)+song('bone')+at(1,11,1.18,wolf,-22),
  wolfStone:()=>p('M-38 37L-30-28 1-41 26-30 40 37Z','metal')+at(0,0,.82,wolf)+jewel(0,23,6,'ice'),
  pineShroud:()=>fan(fir,.96)+at(-5,16,.72,fog('wisp')),
  elderBones:()=>pair(at(0,3,1.39,bone,39))+at(0,-3,.97,skull)+at(0,-14,.85,huntAntlers)
 })
 gallery(['blue','#ffc583','#112846'],{
  falseBottom:()=>at(0,18,1.18,planks)+at(3,-9,1.32,chest,-14),
  portKnife:()=>at(-18,10,1.12,coin(),18)+at(6,0,1.15,hunterKnife,59)+shine,
  silkCargo:()=>fan(planks,.9)+at(0,0,1.25,coat('violet'),-15)+at(0,1,1,links),
  shotChain:()=>at(0,0,1.16,links,28)+pair(at(32,0,1,ball))+at(0,19,1,ball)+at(0,-17,.87,ball),
  pocketCannon:()=>at(0,0,1.17,coat('ruby'))+at(-6,0,1.06,gun,-33)+stars([[30,-20,13]]),
  tidalGun:()=>at(-8,-5,1.54,gun,-14)+at(37,-16,.71,ball)+sea,
  gripRope:()=>rod('M-55 27Q21 39-2-7T33-24','bone',5)+at(14,-2,1.32,gaff,37),
  sailCloak:()=>at(0,-7,1.22,cap('bone'),-13)+at(0,2,.61,compass)+sea,
  hookSquall:()=>tornado+fan(gaff,.91)+stars([[-18,-20,9],[26,17,11]]),
  barrelRaft:()=>pair(at(23,4,1,keg,90))+at(0,-7,.89,keg)+at(0,6,1.02,links)+sea,
  pitchTorch:()=>at(-7,1,1,rod('M0 38V-16','wood',12)+at(0,-17,1.08,fire),29)+at(28,13,.87,keg),
  powderKing:()=>pair(at(23,9,1.12,keg,19))+at(0,-18,1.14,crown)+at(0,12,1.13,ball+wick),
  inkSplash:()=>wheel(7,0,0,poisonDrop(0,-27,.95,'night'))+e(0,0,24,'night')+at(1,0,.83,skull),
  oilSeal:()=>at(-4,1,1.08,chart,-16)+at(10,4,1.26,seal('night','red'),13)+poisonDrop(-25,20,.75,'night'),
  gallowsBell:()=>at(0,-25,1.26,bar)+pair(at(24,7,1,links,90))+at(0,6,1.24,bell)+at(0,2,.46,skull)
 })
 const pinions=c=>pair(at(0,3,.94,drakeWing(c)))
 const peak=p('M-57 39L-40 7-25 16 1-37 34 8 40-4 59 39Z','night')+p('M-19-1L1-37 21-11 0-19Z','mist')
 gallery(['wine','#ffb54d','#430e34'],{
  reedHorn:()=>at(0,2,1.51,hunterHorn,-31)+at(-26,-13,.73,leaf('mint'),-41)+song('sun'),
  caveChant:()=>peak+song('ice')+at(0,12,.87,spiritNote),
  choirWing:()=>pinions('violet')+at(0,5,.81,drakePup('violet'))+pair(at(36,16,.48,spiritNote,23)),
  wingFlick:()=>at(-24,1,1.17,drakeWing('ruby'),7)+l('M-46 5Q-38 33 0 34M-42 23Q-32 40-13 41',gold,3),
  scaleFeint:()=>at(-18,0,.95,scales('blue'),-21)+at(18,0,.95,scales('red'),21)+at(0,0,.7,orbitArrow),
  tailSpiral:()=>rod('M-54 9Q-12 57 28 22C73-15 8-55-15-22Q-27 8 5 6','red',12)+at(-45,18,.66,crystal('sun'),-46)+shine,
  sunCircle:()=>sun+wheel(3,0,0,at(0,-22,.76,drakeWing('brass'),39)),
  coalClaw:()=>at(0,-5,1.38,fire)+at(0,13,1.14,paw('night'),17)+cometBits('brass'),
  flameHood:()=>at(0,10,1.04,coat('ruby'))+at(0,-10,1.21,fire)+at(0,-3,.61,drakePup('night')),
  amberScale:()=>at(0,2,1.16,scales('brass'))+jewel(0,1,20,'sun')+shine,
  furnaceBreath:()=>peak+pair(at(27,4,.86,looseFlame('red'),22))+at(0,10,1.29,fire),
  copperEgg:()=>gearRing(0,3,37,'brass')+at(0,0,1.07,egg,17)+jewel(0,-1,10,'brass'),
  nestMantle:()=>pinions('blue')+at(0,0,.86,egg)+nest,
  sealedVault:()=>at(-5,2,1.35,chest,-4)+at(3,7,1.03,seal('ruby','sun')),
  hatchChorus:()=>fan(egg,.79)+at(0,5,.86,drakePup())+song('bone'),
  wingBuckler:()=>pinions('red')+at(0,5,1.02,scales('metal'))+jewel(0,5,9),
  scarletPike:()=>at(0,1,1,rod('M0-24V48','sun',7)+at(0,-20,.95,crystal('ruby'))+at(0,2,.59,drakeWing('red'),72),46),
  cliffGuard:()=>peak+at(4,-11,.87,drakePup('metal'),8)+at(0,20,.72,scales('ruby'))
 })
 gallery(['cloth','#fff3b7','#301c43'],{
  dustCloak:()=>at(0,-2,1.3,cap('wood'),18)+at(-10,22,.71,fog('bone')),
  coinEdge:()=>e(0,33,39,'night',0,ink,5)+at(-1,-3,1,p('M-13 27L-4-36 11-33 3 31Z','brass')+e(3,-1,9,'sun',3,ink,32),12)+shine,
  wildTicket:()=>at(0,0,1.4,ticket,13)+at(3,-1,.73,seal('violet','mint'),11)+shine,
  openAtlas:()=>at(0,0,1.52,chart)+at(18,-6,.83,compass,26)+l('M-38-11L-28 0M-28-11L-38 0','red',4)
 })
}
