// Материалы, свечение и толщина контуров общие с Таверной. Центр рисунка — (0, 0).
export function biomeCreatures({
 p,f,l,e,at,repeat,wheel,halo,jewel,stars,pair,gaze,teeth,maw,fist,greaves,torso,helmet,pauldrons,horns,
 mantle,hood,paw,ironMask,featherWings,ink,ivory,glint,gold,steel,fire,flask,skull,crown,feather,bell,openBook,hammer,shield
}){
 const body=(d,c,w=4)=>p(d,c,w)
 const cord=(d,c,w=5)=>l(d,ink,w+6)+l(d,c,w)
 const twinkle=stars([[-81,-33,6],[76,43,9],[-46,57,6],[56,-69,5]])
 const objects={}
 // Причал. Чеканная латунь, медянка и затонувшее золото.
 const spray=(c='wisp')=>pair(body('M0 55Q22 38 44 49Q56 24 83 32Q65 34 71 52Q89 40 95 56Q79 55 73 70Q63 80 0 77Z',c,3)+
  l('M17 56Q40 52 45 64M51 47Q55 42 60 41',glint,2.7)+e(85,24,4,c,2))
 const coin=e(0,0,18,'brass',3.3)+e(0,-2,16,'sun',2.4)+jewel(0,-2,9,'sun')+l('M-11 -7 -7 -11',glint,2.2)
 const anchor=body('M-6 -46H6V-32H25V-22H6V29Q26 26 30 9L21 8 44 -10 46 21 39 15Q30 36 0 48Q-33 36 -39 15L-46 21 -44 -10 -21 8 -30 9Q-25 26 -6 29V-22H-25V-32H-6Z','metal')+
  e(0,-45,12,'sun',3)+e(0,-45,5,ink,0)+jewel(0,24,8,'sun')
 const fins=c=>pair(body('M24 -26 81 -63 66 -27 92 -31 65 0 82 9 37 31Z',c)+l('M42 -13 67 -42M46 0 71 -19M51 12 63 9',steel,2.6))
 const lamp=cord('M-12 -21Q0 -46 12 -21',gold,4)+p('M-19 -15H19L15 18H-15Z','sun',3)+at(0,1,.54,fire)+
  p('M-26 -13 -14 -26H14L26 -13ZM-22 15H22V24H-22Z','brass',3)+l('M-11 -11 -8 13M11 -11 8 13',ink,2.2)
 const cap=body('M-49 -1Q-65 -32 -30 -24Q-10 -52 28 -27Q62 -35 49 -6L31 7H-32Z','night')+
  p('M-42 -10Q0 -21 41 -10L33 2Q0 14 -33 2Z','brass',3)+at(0,-11,.38,anchor)
 const trident=body('M-4 63V0L-24 -9V-38L-31 -34 -24 -54 -14 -34 -18 -38 -14 -16 -4 -11 -4 -47 -10 -43 0 -70 10 -43 4 -47 4 -11 14 -16 18 -38 14 -34 24 -54 31 -34 24 -38V-9L4 0V63Z','sun',3)+jewel(0,-6,9,'wisp')
 Object.assign(objects,{
  wharfGuard:()=>at(0,3,.94,greaves('pine')+torso('blue')+pauldrons('pine'))+
   at(0,-39,.85,helmet('pine','sun'))+at(0,-71,.8,cap,-9)+
   at(-45,20,1.15,anchor,-24)+paw(-38,22,'metal')+
   at(44,30,.87,shield('pine','ice'),8)+at(44,30,.45,anchor),
  fogLamp:()=>halo(0,0,83,'#78efdb',.25)+mantle('leaf',gold)+at(-10,-31,.91,hood('pine','sun'))+
   at(-15,-74,.77,cap,-6)+at(-54,29,.83,anchor,-26)+paw(-46,36,'brass')+
   halo(55,0,43,'#ffb74c',.48)+at(55,-1,1.46,lamp,4)+paw(48,-45,'bone')+
   pathMist(),
  hookCrab:()=>pair(cord('M34 22Q77 23 84 54 M31 35Q69 40 68 69 M27 47Q52 55 49 75','#d6485c',8))+
   body('M-57 21Q-51 -24 0 -24Q45 -24 57 21L40 53Q0 65 -40 53Z','hair')+
   pair(e(21,-16,15,'hair',3)+e(21,-19,10,'bone',2.5)+e(18,-18,5,ink,0,ink,7))+
   at(0,14,.62,maw)+at(-59,-11,.95,p('M-15 17Q-52 -24 -2 -66L-7 -26 21 -52Q51 -10 10 18Z','red',4)+l('M-23 -19 -15 -41',ivory,3),-16)+
   at(60,-8,.9,p('M-16 12Q-44 -9 -18 -46L-2 -26 22 -61Q47 11 8 18Z','red',4),23)+
   at(61,-47,1.08,coin,13)+stars([[76,-66,8],[-31,-58,7]])+jewel(0,44,12,'wisp'),
  foamGull:()=>pair(body('M8 3Q36 -24 96 -67L85 -31 92 -35 70 0 80 -5Q60 30 16 32Z','mist')+
   f('M81 -37 94 -65 56 -36 66 -33 50 -11 72 -22Z','night')+l('M31 19 61 -6M30 7 51 -17',steel,3))+
   p('M-19 -22Q-42 0 -29 34L-6 69 -1 55 18 70 32 25Q43 -12 14 -22Z','mist',4)+
   pair(at(21,46,.52,fist('sun')))+e(-4,-27,38,'mist',3.6,ink,33)+
   at(-7,-27,.91,gaze('ice'))+p('M-5 -23Q-32 -19 -48 4L-30 -2 1 4 14 -14Z','sun',3.3)+
   at(-4,-54,.95,cap,6)+at(-5,21,.58,anchor,-12),
  brineJelly:()=>halo(0,-10,83,'#5eeffc',.24)+
   repeat(5,i=>at((i-2)*24,3,1,cord('M0 0Q-18 17 2 34T0 70',i%2?'#9c84e2':'#58efe3',8),18-i*10))+
   body('M-78 -4Q-68 -72 0 -76Q66 -70 78 -4Q85 16 62 12Q49 28 31 16Q9 33 -12 17Q-29 29 -46 15Q-75 23 -78 -4Z','wisp')+
   f('M-59 -15Q-38 -62 -5 -60Q-21 -31 -12 -15Z','#e7ffff80')+at(1,-20,1.27,gaze('violet'))+
   e(0,-47,8,'violet',2)+pair(e(42,-30,6,'ice',2)+e(47,-20,3,'ice',1.8))+
   stars([[-29,-56,9],[64,29,6],[-79,21,6]]),
  rumKeg:()=>wheel(8,0,-8,body('M-8 -51 -18 -81 18 -81 8 -51Z','brass')+e(0,-76,5,'bone',2),22)+
   e(0,-8,63,'black',4)+p('M-59 -32Q0 -45 59 -32L63 -15Q0 -25 -63 -15Z','wood',3)+
   pair(e(44,-25,4,'sun',2))+at(0,-3,1.13,gaze('hair'))+at(0,31,.7,skull)+
   e(0,-55,19,'brass',3.4)+e(0,-55,11,'red',2.2)+l('M0 -55 6 -60',glint,3)+spray(),
  reefKnight:()=>fins('red')+at(0,0,1,greaves('metal')+torso('pine'))+
   at(0,-31,1,helmet('metal','ice'))+
   pair(body('M23 -62 47 -80 45 -95 60 -84 57 -68 75 -74 72 -57 36 -40Z','red',3.5))+
   at(60,0,1.02,trident,9)+paw(53,34,'pine')+
   at(-41,24,.94,shield('blue','wisp'),-16)+at(-38,24,.46,skull),
  anglerKing:()=>p('M28 0Q69 -53 94 -25L76 -4 96 24Q67 27 35 14Z','leaf',4)+
   cord('M-6 -38Q-17 -111 -69 -68L-71 -48',steel,4)+at(-70,-40,.75,lamp)+
   body('M-57 0Q-49 -60 -12 -49Q49 -71 70 -18L58 34Q8 91 -62 49Z','blue')+
   at(-6,-19,1.12,gaze('acid'))+at(-13,10,1.43,maw,-12)+
   at(17,-64,1.09,crown,18)+at(8,54,1.05,coin)+pair(jewel(37,49,10,'wisp')),
  anchorTwin:()=>at(-4,1,1,greaves('night')+torso('pine'))+
   p('M-43 2 -52 -32 -25 -62 29 -67 51 -30 42 4 10 19 -23 15Z','blue',4)+
   pair(p('M2 -1Q24 -7 42 -20L31 13 14 29 1 15Z','mist',3))+
   at(-2,-24,.9,gaze('ice'))+at(-5,-54,1,
    body('M-42 5Q-43 -28 -17 -31Q15 -37 36 -11L54 -23 48 -8 67 0 42 5Q13 -6 -42 10Z','ruby')+
    l('M-21 -20Q-5 -27 12 -23',gold,3),-10)+
   cord('M-26 -45 39 -16',ink,2)+e(15,-24,14,'black',3)+l('M10 -31 17 -21',steel,2)+
   e(44,-5,9,'none',4,gold)+at(-3,4,.53,maw)+
   at(-45,23,1.29,anchor,-16)+paw(-38,31,'brass')+paw(54,41,'brass')+at(38,23,.68,coin),
  oarTwin:()=>at(0,-3,.97,mantle('blue',ivory))+at(4,-35,.92,hood('wine','ice'),9)+
   p('M-49 -64Q-12 -85 21 -70L48 -88 39 -66 59 -54 29 -54Q-12 -71 -49 -49Z','red',3.6)+
   at(-5,15,1,body('M-5 -20 -20 -40 -17 -91 16 -91 20 -40 5 -20V75H-5Z','wood')+
    l('M-7 -75V-47M5 -54V-34',ivory,2.8)+p('M-16 -84H16V-69H-16Z','brass',3),57)+
   paw(-46,39,'bone')+paw(24,-3,'bone')+at(44,38,.68,lamp),
  tideQueen:()=>halo(0,-5,90,'#70fff2',.4)+fins('blue')+mantle('pine',gold)+
   pair(p('M14 -66Q59 -66 46 -20T64 30Q16 46 19 -6Z','wisp',3.5))+
   body('M-37 -35Q-35 -74 0 -62Q40 -63 37 -31L25 -7 0 7 -26 -7Z','blue')+
   at(0,-35,.88,gaze('sun'))+l('M-10 -15Q0 -10 10 -18',ink,2.8)+
   body('M-36 -53 -51 -90 -21 -78 0 -99 21 -78 51 -90 36 -53 0 -42Z','sun',3.3)+
   jewel(0,-69,17,'wisp')+pair(jewel(27,-64,8,'ice')+at(33,22,.58,coin))+at(0,37,.59,anchor)+
   at(-65,-3,.92,trident,-10)+paw(-57,36,'wisp')+paw(59,19,'wisp')+at(66,-12,1.28,coin,-15)+spray()+twinkle,
  leviathan:()=>halo(0,0,91,'#58dfdc',.26)+fins('leaf')+
   pair(body('M21 -44Q55 -50 62 -91Q83 -36 42 -15Z','sun')+l('M45 -39 61 -66',glint,3))+
   body('M-67 -2 -48 -45 -25 -51 0 -79 21 -57 54 -44 68 -5 57 41 22 66H-26L-61 31Z','pine')+
   pair(p('M13 -21 59 -37 42 -13 51 3 12 -3Z','blue',3.6)+jewel(51,-12,8,'ice'))+
   at(0,-23,1.29,gaze('hair'))+jewel(0,-48,14,'ice')+
   body('M-49 1Q0 -13 49 1L37 42 0 59 -38 42Z',ink)+
   at(0,0,1,teeth(7,86,24))+at(0,39,1,teeth(5,63,18),180)+
   pair(cord('M22 -3Q90 -12 86 31Q81 51 68 33',gold,4))+spray('blue')+at(-52,49,.68,anchor,28)+twinkle
 })
 function pathMist(){
  return l('M-84 50Q-54 42 -31 52T31 53M3 66Q32 56 50 62T86 60','#abfeffaf',3)
 }
 // Оранжерея. Колючие чашелистики, светящиеся колбы и капли нектара.
 const leaf=(c='leaf')=>p('M0 29Q-31 6 -10 -10L0 -34Q6 -21 14 -14Q27 8 0 29Z',c,3)+
  l('M0 27 -1 -17M0 10 -10 1M-1 0 9 -9','#deff9d',2.2)
 const bloom=(c='violet',center='sun')=>wheel(6,0,0,p('M0 -3Q-24 -20 0 -35Q24 -22 0 -3Z',c,2.4))+
  e(0,0,13,center,2.7)+jewel(0,0,8,'sun')
 const wreath=pair(p('M25 42Q104 28 51 -39L42 -25 39 -56 32 -80 53 -66 78 -61 63 -55 80 -24 94 -29 83 -7 85 12 95 20 80 22Q64 56 33 60Z','leaf',3.5)+
  l('M56 39Q97 5 54 -52','#a8f771',2.8))
 const pot=body('M-51 -7H51L36 42Q0 58 -36 42Z','wood')+p('M-56 -11H56V4H-56Z','brass',3.6)+
  l('M-31 11 -27 31M26 30 31 11',gold,3)+jewel(0,23,14,'mint')
 const feelers=pair(cord('M13 -29Q12 -72 48 -69',gold,3)+e(48,-69,7,'acid',2.6))
 const petals=pair(at(42,27,1.21,leaf('acid'),53)+at(52,52,1,leaf(),78)+at(28,57,.9,leaf('mint'),42))
 const acidDot=p('M0 -10Q-13 6 0 10Q13 7 0 -10Z','acid',2.2)+l('M-3 3 -2 0',glint,2)
 const spores=stars([[64,-45,6],[-81,-17,7],[64,39,7],[-46,67,6],[41,-74,6]],'#edff98')+
  e(-64,16,5,'acid',2)+e(-67,-52,3,'acid',1.8)+e(71,13,4,'acid',2)
 Object.assign(objects,{
  potGuard:()=>at(0,15,.8,greaves('wood'))+pair(at(25,-59,1.07,leaf('acid'),36))+
   body('M-48 -26H48L39 9 0 30 -39 9Z','wood')+p('M-53 -47H53V-28H-53Z','brass',3.5)+
   at(0,-17,.95,gaze('mint'))+l('M-34 -43 -21 -34 -27 -22',ink,3)+
   pair(p('M29 0 71 -16 83 11 62 37 31 30Z','leaf',3.5)+paw(65,36,'brass'))+
   at(0,21,.95,pot)+at(-5,37,.67,bloom('ruby')),
  seedKeeper:()=>mantle('leaf',ivory)+at(-5,-28,.91,hood('pine','acid'))+
   p('M-81 -45 -38 -62Q-4 -99 38 -65L71 -44Q26 -53 -4 -43T-81 -45Z','acid',3.6)+
   at(-35,-62,.7,bloom())+at(53,5,1.02,leaf('acid'),12)+
   cord('M51 -10Q31 3 55 59','#7cad4d',6)+at(53,-32,.75,bloom('hair'))+
   at(-43,25,1.44,flask('wisp'),-24)+paw(43,30,'wood')+paw(-52,46,'wood')+jewel(4,36,13,'sun')+spores,
  sapSlug:()=>body('M-66 59Q-68 -11 -34 -16Q-41 -50 -9 -58Q64 -67 69 -4L58 35 81 53Q51 72 -66 59Z','brass')+
   e(20,-8,51,'sun',4)+l('M-8 26C-6 55 78 19 54 -25C36 -58 -4 -34 3 -11Q11 9 33 -4Q39 -17 23 -19','#9c532c',7)+
   at(-39,-5,.88,feelers)+body('M-74 8Q-66 -31 -29 -28Q-4 -22 -3 10Q-4 58 79 42Q67 83 4 72L-19 81 -68 65 -81 48Z','acid')+
   at(-37,1,.79,gaze('hair'))+l('M-59 23Q-50 30 -29 24',ink,3)+at(-62,38,.68,acidDot)+
   l('M21 -44Q40 -45 51 -31',ivory,4)+at(50,-49,.84,leaf('leaf'),37),
  thornMantis:()=>feelers+pair(at(29,29,1.45,leaf(),36))+
   e(0,23,23,'pine',4,ink,46)+pair(body('M21 27 58 -9 83 36 96 24 83 -22 54 -31 17 2Z','leaf'))+
   pair(body('M45 73Q62 55 56 12L75 20Q78 64 45 73Z','bone')+l('M83 47 67 34 66 8',ink,6))+
   body('M-47 -43 -35 -68 -5 -44 43 -65 51 -28 0 7Z','acid')+at(0,-29,1.18,gaze('ruby'))+
   p('M-18 -9 -5 -14 0 6 6 -14 17 -10 9 12 -9 12Z','metal',3)+jewel(0,38,12,'violet'),
  pollenMoth:()=>pair(body('M7 6Q1 -56 90 -79Q103 -10 55 4Q89 18 73 59Q40 77 9 29Z','violet')+
   p('M20 -3 30 -42 74 -62 52 -17Z','leaf',3)+e(47,-32,13,'sun',3)+e(47,-32,6,'night',2)+
   at(50,29,.78,leaf('acid'),-33))+e(0,20,19,'pine',3,ink,53)+
   at(0,-15,.94,feelers)+e(0,-18,33,'leaf',3.5)+at(0,-19,.72,gaze('acid'))+
   at(0,24,.87,bloom('red'))+spores,
  snapBud:()=>petals+cord('M0 54Q26 26 3 -12','#5eb034',13)+
   at(0,-17,1,pair(at(52,-35,1.01,leaf(),40))+
    body('M-62 -14Q-41 -70 15 -55Q62 -50 62 3Q44 55 -20 45Q-60 39 -62 -14Z','ruby')+
    at(0,-29,1.15,gaze('acid'))+p('M-53 4Q-15 -12 54 3Q20 61 -53 4Z',ink,3)+
    at(0,0,.98,teeth(7,90,17))+at(2,22,1,teeth(4,53,13),180)+
    pair(e(49,-15,4,'bone',1.6)+e(45,-25,3,ivory,0)),-12)+
   at(32,16,.91,acidDot)+at(-20,55,.63,bloom('hair')),
  thornUrn:()=>wreath+pair(at(22,-66,1.01,leaf('acid'),21))+
   body('M-37 -56H37L30 -19C72 4 50 54 31 60L37 74H-37L-31 60C-50 54 -72 4 -30 -19Z','pine')+
   p('M-48 -58H48V-42H-48ZM-37 51H37V63H-37Z','sun',3)+
   at(0,-21,.89,gaze('violet'))+at(0,20,1,bloom('ruby'))+pair(at(69,12,.56,bloom('violet')))+spores,
  nettleFae:()=>halo(0,0,89,'#a4f86b',.26)+featherWings('acid')+
   pair(at(46,45,1.24,leaf('leaf'),-32))+p('M-18 -4 0 -25 18 -4 13 19 36 56 1 77 -36 56 -12 19Z','violet',3.5)+
   at(0,-24,.75,hood('leaf','sun'))+at(-6,-70,.83,bloom())+jewel(0,28,14,'acid')+
   pair(at(44,14,1.1,flask('mint'),24)+at(31,21,.58,fist('bone')))+spores,
  thornHorn:()=>wreath+pair(cord('M15 22 58 40 77 71M21 17 72 22 89 47','#487846',7))+
   body('M-54 7Q-57 -33 -11 -45Q39 -56 52 -4Q65 60 0 71Q-45 67 -54 7Z','violet')+
   pair(body('M5 10 54 -5 54 30 13 64Z','pine',3)+l('M41 11 35 29 18 43',gold,3.7))+
   e(0,-13,46,'leaf',4,ink,29)+at(0,-14,1.08,gaze('sun'))+
   body('M-18 -29 -6 -66 -18 -91 0 -80 22 -95 9 -62 16 -28 0 -10Z','bone')+jewel(0,35,13,'ruby'),
  honeyBell:()=>pair(at(49,-38,1.26,leaf('leaf'),54)+at(44,0,1.31,leaf('mint'),80))+
   at(0,8,2.44,bell)+at(0,-10,1.07,gaze('ruby'))+at(0,-53,.96,bloom('hair'))+
   pair(p('M34 38Q24 59 34 67Q46 66 39 38Z','sun',2.4)+l('M33 53 33 59',glint,2.1))+spores,
  briarDuchess:()=>halo(0,-4,90,'#cc68fb',.38)+wreath+mantle('violet',gold)+
   wheel(9,0,-28,at(0,-70,.87,leaf('ruby')))+e(0,-28,39,'pine',3.8)+
   at(0,-31,.87,gaze('acid'))+l('M-13 -13Q2 -6 15 -17',ivory,2.4)+
   at(0,-68,.99,crown)+pair(at(31,-4,.56,bloom())+at(56,24,1.27,flask('acid'),19)+paw(50,44,'pine'))+
   at(0,33,1.18,bloom('ruby'))+spores,
  orchidHunter:()=>halo(0,-1,88,'#9bff66',.2)+at(-6,-3,.94,mantle('pine',gold))+
   at(-10,-25,.89,hood('leaf','violet'),-14)+at(-6,-77,.58,bloom('mist'))+
   at(-40,-63,.85,leaf('mint'),-47)+at(27,-61,.98,leaf(),43)+
   body('M-5 40Q83 6 38 -76Q92 -27 71 21Q54 66 -5 40Z','metal')+
   l('M65 -26Q73 8 49 25',glint,3)+cord('M-62 56 22 39',gold,11)+jewel(24,38,13,'ruby')+
   paw(-10,43,'wood')+at(-65,-3,.84,bloom('violet'))+paw(-57,23,'wood')+spores
 })
 // Горнило. Тёмная окалина над раскалённым металлом.
 const embers=stars([[-82,18,8],[66,-51,7],[18,-88,6],[82,24,5],[34,68,6]],'#ffda5c')+
  l('M-65 -43 -72 -54M78 4 86 -14M-39 57 -46 47','#fd6f3a',3.3)
 const blaze=halo(0,-19,76,'#ff5533',.27)+pair(at(33,-30,1.53,fire,28))+at(0,-40,1.85,fire)
 const plume=c=>pair(body('M11 3Q36 -53 94 -82L84 -43 97 -48 74 1 87 -3 44 38 49 19 21 44Z',c)+
  p('M26 16 80 -55 67 -19 78 -24 40 14 56 -17Z','sun',2.4)+l('M37 9 67 -31',ivory,3))
 const oven=body('M-35 48V16C-35 -19 35 -19 35 16V48Z','night')+at(0,19,.93,fire)+
  l('M-20 1V47M0 -7V46M20 1V47',ink,5)+p('M-43 41H43V53H-43Z','brass',3)
 const anvil=body('M-51 -21H40V-11H64Q55 9 26 9L19 19 38 29V36H-34V29L-20 18 -25 6 -51 -2Z','black')+
  p('M-53 -27H42V-16H-53Z','metal',3)+l('M-31 -23 -6 -23',glint,3)+jewel(2,7,13,'sun')
 const mask=at(0,0,.92,ironMask('black'))+p('M-37 -15Q0 -29 37 -15L36 -2Q0 -18 -36 -2Z','brass',3.1)
 Object.assign(objects,{
  ironMask:()=>blaze+at(0,11,.86,greaves('night'))+pauldrons('black')+
   body('M-54 44V-20Q0 -104 54 -20V44L39 66H-39Z','metal')+
   p('M-42 -12Q-10 -58 43 -13V1L0 -5 -42 1Z','night',3.7)+at(0,-16,1.03,gaze('hair'))+
   at(0,9,.93,oven)+pair(e(42,25,5,'sun',2)+paw(69,29,'brass'))+embers,
  bellowsImp:()=>pair(p('M16 -6Q65 -24 84 -62L86 -5 72 -14 48 14Z','red',3.5))+
   at(0,-26,.83,horns('bone'))+e(0,-27,46,'hair',4,ink,38)+
   at(0,-35,.95,gaze('sun'))+at(0,-12,.74,maw)+
   at(-3,24,.92,body('M-90 0 -45 -18 -28 -52 55 -41 83 -54 83 -38 58 -19 49 -5 63 8 52 21 79 42 79 55 -35 36 -46 8Z','wood')+
    l('M-26 -34 55 -25M-38 -19 44 -10M-37 -3 48 7M-32 15 45 22',gold,3.8)+
    p('M-94 -8H-53V12H-94Z','metal',3),9)+paw(54,4,'brass')+paw(47,54,'brass')+at(-74,2,.75,fire,-78),
  coalPup:()=>blaze+pair(body('M12 30 55 -5 69 44 55 73 19 75Z','black')+
   at(38,60,.75,fist('hair'))+l('M31 70V62M42 70V62',ink,2.4))+
   body('M-56 -63 -24 -48 12 -51 59 -70 50 -26 58 2 38 28 0 41 -40 26 -56 3 -47 -20Z','black')+
   pair(f('M46 -52 25 -40 43 -27Z','hair')+l('M37 -4 27 9 38 7 28 21','#ff754a',3))+
   at(0,-15,1.16,gaze('sun'))+e(0,14,24,'brass',3,ink,17)+p('M-11 5H11L0 15Z','night',2.5)+
   l('M0 13 0 20 -11 17 M0 20 9 17',ink,2.5)+jewel(0,43,12,'red')+embers,
  giltSkink:()=>body('M-21 7Q56 25 76 -71Q114 -14 57 53Q22 78 -41 46Z','hair')+
   l('M36 5 61 19 53 24 61 40 40 32 41 47','#ffef94',4)+
   pair(at(32,54,.78,fist('sun'))+at(32,68,.68,teeth(3,43,12)))+
   at(-22,-7,1.04,body('M-53 -9 -39 -37 -23 -33 -7 -63 4 -44 39 -66 37 -38 58 -36 38 16 13 40 -42 29Z','sun')+
    p('M-56 2 -7 9 34 -3 10 34 -42 26Z','brass',3)+at(-10,-12,1,gaze('ruby'))+
    l('M-45 16 -9 18 2 14',ink,3.5)+pair(jewel(22,-31,10,'hair')),-8)+at(-55,36,.85,coin)+twinkle,
  ashKite:()=>plume('night')+at(0,24,1.16,feather('black'),127)+
   body('M-20 22 -12 -17 29 -41 38 -3 18 21 31 68 0 55 -11 65Z','black')+
   pair(at(24,37,.62,fist('sun')))+
   at(-6,-18,.93,body('M-47 -27 -33 -50 4 -39 46 -60 30 -28 42 17 10 32 -17 37 -44 10Z','mist')+
    gaze('hair',1.05)+body('M-29 12 -3 2 11 14 -14 25 -23 20 -30 32Z','sun',3),-6)+jewel(0,19,10,'red')+embers,
  magmaBell:()=>pair(body('M13 44 40 -76 66 -55 60 -34 76 -42 90 43Z','black')+
   l('M55 -29 64 -9 56 3 70 21 63 40','#ff772a',5))+
   at(0,1,2.54,bell)+at(0,-18,1,gaze('ruby'))+at(0,38,.96,fire)+
   l('M-50 47 -39 47 -36 63 -33 46M29 51 35 73 40 54',gold,6)+embers,
  slagDrake:()=>plume('red')+at(0,10,.89,greaves('night'))+horns('brass')+
   body('M-53 -28 -19 -42 3 -67 18 -41 53 -28 44 9 20 34 0 53 -28 26 -46 16Z','black')+
   at(0,-17,1.14,gaze('hair'))+at(0,10,.92,maw)+
   pair(l('M35 10 32 0 48 -13',gold,2.7)+e(14,1,3,'sun',1))+at(0,44,1.31,fire)+embers,
  glassOx:()=>pair(body('M11 19 45 -7 67 22 58 39 73 68 32 75 13 42Z','blue')+
   p('M31 50 58 47 71 68 31 75Z','night',3))+
   pair(body('M39 2Q95 -28 84 -88L67 -58 58 -69 52 -31 17 -17Z','ice')+l('M52 -22 76 -64',glint,4))+
   body('M-54 -34 -13 -50 0 -66 17 -52 56 -37 36 15 24 40 -27 40 -38 10Z','wisp')+
   at(0,-10,1.06,gaze('ruby'))+e(0,25,34,'blue',3.8,ink,22)+pair(e(14,20,5,ink,0))+
   e(0,39,13,'none',6,gold)+jewel(0,-34,14,'sun')+twinkle,
  tongMaster:()=>at(0,1,1,greaves('black')+torso('hair'))+at(-9,-32,1.1,mask,-8)+
   at(47,13,.83,cord('M-16 62 19 -28 9 -67M16 62 -19 -28 -9 -67',steel,8)+e(0,11,7,'sun',2),17)+
   at(70,-48,.91,fire,11)+paw(35,51,'brass')+at(-57,4,1.36,hammer,-19)+paw(-53,32,'wood')+embers,
  slagLadle:()=>mantle('ruby',gold)+at(13,-31,.87,hood('wood','hair'),13)+
   at(-3,-74,.77,fire)+pair(jewel(36,38,12,'sun'))+
   cord('M-49 -1 56 54',gold,8)+at(-46,-4,1,body('M-45 -8H45L29 21Q-5 37 -35 17Z','black')+
    e(0,-7,45,'sun',3,ink,10)+l('M-26 -9 2 -10 14 -7',glint,3),-15)+at(-46,-30,.94,fire)+
   paw(29,37,'brass')+paw(-35,29,'brass')+embers,
  goldSmith:()=>blaze+greaves('black')+torso('night')+pauldrons('brass')+
   at(0,-33,1.1,helmet('black','sun'))+at(0,-65,.89,crown)+
   at(-56,-11,1.64,hammer,-26)+paw(-49,11,'metal')+
   at(59,7,1.19,coin)+paw(54,32,'wood')+
   at(-4,49,1.01,anvil)+at(0,13,.61,fire)+embers,
  emberPhoenix:()=>halo(0,-6,91,'#ff8b25',.33)+plume('hair')+
   pair(at(24,47,1.36,feather('red'),97)+at(51,46,1.07,feather('sun'),104))+
   body('M-29 11 -16 -37 0 -8 19 -41 39 16 23 54 0 86 -10 48 -32 51Z','red')+
   at(0,-25,1.1,body('M-40 -32 -23 -41 -35 -63 5 -40 36 -61 24 -34 47 -40 39 4 17 26 0 32 -23 19 -40 3Z','sun')+
    gaze('ruby')+p('M-11 8 3 1 14 12 0 29Z','hair',3))+
   jewel(0,16,16,'wisp')+at(0,48,.85,fire)+twinkle+embers
 })
 // Архив. Сургуч, латунные замки и чернила с серебряной искрой.
 const glyphs=pair(at(72,20,.62,feather('violet'),-33)+stars([[53,46,8],[77,-35,7],[30,-67,6]]))
 const page=body('M-28 -38H26L34 34H-21Z','bone',3.3)+
  l('M-17 -25 14 -25M-15 -13 12 -13M-11 0 2 0M-8 9 10 9','#735166',2.8)+
  p('M-37 -45H29Q37 -40 30 -32H-35Q-41 -39 -37 -45ZM-24 29H41Q48 35 42 43H-24Q-31 34 -24 29Z','sun',3)+
  e(13,15,12,'red',2.6)+jewel(13,15,7,'ruby')
 const seal=wheel(12,0,0,e(0,-18,8,'ruby',2.4))+e(0,0,21,'red',2)+jewel(0,0,14,'sun')
 const inkwell=p('M-12 -22H12V-9L24 0 20 24H-20L-24 0 -12 -9Z','violet',3)+
  p('M-16 -23H16V-13H-16Z','sun',2.4)+l('M-14 3 -12 14',glint,2.4)+jewel(2,7,10,'ice')
 const lock=cord('M-24 -9V-27C-24 -65 24 -65 24 -27V-9',gold,9)+
  body('M-36 -14H36L43 -5 39 36 0 52 -38 36 -43 -5Z','brass')+
  at(0,6,.83,gaze('ice'))+p('M-5 28A8 8 0 1 1 5 28L9 39H-9Z','night',2)
 const lens=(x,y)=>e(x,y,17,'#e1fdff57',3,gold)+l('M'+(x+3)+' '+(y-9)+'l5 4',glint,2)
 const wingPages=pair(body('M17 25 36 -23 92 -64 78 13 61 10 44 31Z','bone')+
  l('M43 -13 76 -39 M42 -1 72 -22 M47 8 68 -5','#755273',2.7)+
  p('M24 -5 61 -66 83 -47 38 -18Z','mist',3))
 Object.assign(objects,{
  folioGuard:()=>greaves('blue')+at(0,-10,.9,torso('violet'))+
   at(-6,-38,.95,helmet('cloth','violet'))+at(-6,-77,.59,seal)+
   at(-56,-10,1.35,feather('bone'),-49)+paw(-58,17,'brass')+
   at(31,30,.92,body('M-34 -58H49V46H-34Q-57 39 -45 15V-39Q-46 -54 -34 -58Z','wine')+
    l('M-20 -52V41M-10 -44H38V33H-9Z',gold,3)+at(11,-9,.62,lock),11),
  quillScribe:()=>halo(0,0,82,'#a584ff',.25)+
   at(-4,-10,1,body('M-9 10Q-39 -1 -26 -39L-17 -35Q-11 -64 24 -81L47 -89 36 -38 22 -30 34 -29Q26 6 -9 10Z','mist')+
    l('M-16 21 29 -62M-1 -5 -20 -25M6 -19 20 -22','#68598a',3),21)+
   at(-10,30,1.7,p('M-12 -22H12V-9L28 0 23 24H-23L-28 0 -12 -9Z','violet',3)+
    p('M-16 -23H16V-13H-16Z','sun',2.4)+l('M-15 17 10 17',ivory,2),-9)+
   at(-9,42,.96,gaze('sun'),-9)+at(-59,28,.67,fist('blue'))+at(39,44,.67,fist('blue'))+glyphs,
  inkBlob:()=>p('M-85 58Q-67 34 -71 14Q-59 8 -54 -11Q-54 -30 -19 -45L-4 -80Q0 -62 33 -41Q70 -25 58 13Q75 16 83 48Q40 77 17 58Q-38 89 -85 58Z','cloth',4)+
   f('M-44 12Q-50 37 -17 27Q33 40 56 10Q61 28 68 42Q28 58 14 46Q-21 71 -62 49Z','night')+
   at(0,-10,1.2,gaze('ice'))+at(0,21,.78,maw)+l('M-36 -29Q-33 -34 -16 -37',steel,4)+
   e(-61,-36,10,'violet',3)+e(74,-20,7,'blue',3)+e(38,-63,5,'cloth',2.5)+twinkle,
  paperBat:()=>wingPages+
   body('M-29 -14 -42 -60 -14 -37 13 -37 46 -61 33 -15 24 11 21 74 1 52 -22 77 -23 11Z','cloth')+
   pair(p('M23 -30 37 -47 27 -22Z','violet',2))+at(0,-14,.95,gaze('sun'))+at(0,6,.46,maw)+
   at(0,32,.72,seal)+glyphs,
  sealBeetle:()=>pair(cord('M39 14 67 0 86 -27M37 24 72 22 85 43M33 35 59 59 60 74','#9677c1',8))+
   feelers+e(0,-22,43,'night',3.6,ink,35)+at(0,-36,1.03,gaze('red'))+
   at(0,22,1.83,seal)+l('M-4 -20 2 -6 -5 5M1 46 8 56 5 64',ink,3.8)+pair(e(37,18,4,'sun',2)),
  dustSprite:()=>halo(0,0,84,'#bd99fc',.37)+
   body('M-51 -19Q-54 -65 -21 -52C-19 -95 60 -66 45 -37Q81 -22 52 24Q74 53 24 58L43 70Q-10 89 -35 55L-23 51Q-79 51 -68 17Q-96 -3 -51 -19Z','violet')+
   at(-8,-9,1.21,gaze('ice'))+l('M-27 21Q-13 25 7 15',ink,3)+
   at(32,-18,.92,page,18)+at(15,49,.66,feather('bone'),32)+glyphs,
  scrollSerpent:()=>p('M-70 55Q-60 2 -10 8Q46 25 26 -6L-1 -20 12 -48Q101 -31 57 16Q48 32 69 37L87 29Q81 78 12 60Q-48 91 -70 55Z','bone',4)+
   l('M47 -29Q29 -17 37 -6M62 -10Q43 -6 44 9M-34 20 -10 45M-53 34 -38 51M1 27 9 50','#915f55',3.1)+
   at(-16,-32,1.08,page,-8)+at(-16,-46,.78,gaze('ice'))+at(-11,-15,.59,maw)+
   at(38,42,.92,seal)+glyphs,
  bookWarden:()=>mantle('wine',gold)+at(0,-30,.94,hood('night','red'))+
   p('M-64 -64 0 -97 63 -66 2 -48Z','cloth',4)+l('M-52 -62V-28',gold,4)+jewel(-52,-25,8,'sun')+
   at(0,27,1.63,openBook)+pair(paw(52,46,'metal'))+at(0,30,.72,lock)+twinkle,
  brassLock:()=>at(0,6,.9,greaves('black')+pauldrons('brass'))+
   at(0,-7,1.51,lock)+pair(paw(68,31,'metal')+jewel(68,31,9,'violet'))+
   at(-12,-34,.48,seal)+glyphs,
  wingKey:()=>at(0,-14,1,featherWings('mist'))+
   at(0,1,.95,body('M-10 -20H10V35H33V46H23V56H34V69H-10Z','sun')+
    e(0,-34,41,'brass',4)+e(0,-34,30,'violet',3)+
    at(0,-34,.86,gaze('ice'))+p('M-20 1H20V14H-20Z','sun',3.2)+jewel(0,8,11,'blue'),23)+glyphs,
  inkJudge:()=>halo(0,-8,91,'#b86fff',.36)+pair(at(51,-19,.98,page,18))+mantle('cloth',gold)+
   pair(p('M-1 -20 32 -9 24 4 35 6 14 25 20 31 0 49Z','mist',3))+
   at(0,-37,.86,hood('wine','sun'))+body('M-53 -49 -46 -87H46L53 -49 0 -62Z','night')+
   l('M-42 -76H41',gold,4)+jewel(0,-70,15,'ruby')+lens(18,-36)+at(0,34,.76,seal)+
   at(-59,-6,1.43,hammer,-19)+paw(-48,31,'wood')+at(56,15,1.19,inkwell,12)+paw(46,45,'brass')+twinkle,
  lastReader:()=>halo(0,-9,90,'#8485ff',.41)+wingPages+at(0,-4,1,mantle('blue',steel))+
   body('M-40 -41Q-43 -79 8 -78Q51 -78 48 -34L51 11 30 25 26 -7 -28 -7 -35 24 -50 12Z','violet')+
   e(0,-33,34,'night',3,ink,33)+at(0,-34,.84,gaze('wisp'))+
   pair(lens(18,-34))+l('M-8 -15 1 -11 9 -15',glint,2.6)+at(-1,-72,.83,crown)+
   at(0,35,1.69,openBook)+at(0,53,.81,seal)+pair(paw(59,47,'bone'))+twinkle
 })
 return objects
}
