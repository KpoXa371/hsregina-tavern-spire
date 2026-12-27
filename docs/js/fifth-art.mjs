// Палитры и префиксы градиентов подставляет общий svg() из art.mjs.
// Центр композиции — (0,0). Витражи карт и маленькие медальоны рисуются отдельно.
const plum='#201326',light='#fff9cc'
const tone=c=>c==='none'||c.startsWith('#')?c:'url(#@'+c+')'
const fill=(c,w=2.7)=>'fill="'+tone(c)+'" stroke="'+plum+'" stroke-width="'+w+'"'
const p=(d,c,w)=>'<path d="'+d+'" '+fill(c,w)+'/>'
const l=(d,c=light,w=2)=>'<path d="'+d+'" fill="none" stroke="'+tone(c)+'" stroke-width="'+w+'"/>'
const e=(x,y,r,c,h=r,w=2.7)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" '+fill(c,w)+'/>'
const g=(x,y,s,a,b)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')">'+b+'</g>'
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const spin=(n,b)=>many(n,i=>g(0,0,1,360*i/n,b))
const reflect=b=>b+'<g transform="scale(-1 1)">'+b+'</g>'
const spark=c=>p('M0-12 3-3 10 0 3 3 0 13 -3 3 -10 0 -3-3Z',c,1.3)
const gem=(c='ruby')=>p('M0-11 9 0 0 13 -9 0Z',c)+p('M-6 0 0-8 1 1Z',light,0)
const rays=c=>spin(9,p('M-1 -24 3-29 1-44 -2-33Z',c,0))
const shine=(c,b)=>rays(c)+b+g(-38,-17,.75,12,spark(c))+g(39,10,.64,9,spark(light))
const medal=(x,y,c)=>e(x,y,7,c,7,2)+e(x-2,y-2,2,light,2,0)

const board=p('M-74 23-26 13 70 17 74 40 -68 46Z','wood')+l('M-59 30 55 25M-27 37 31 33','#703642',2)
const mug=p('M8-7Q33-13 28 3T8 14Z','sun')+p('M11-2Q25-6 22 3T11 9Z','dusk',1.5)+
 p('M-16-16H15L12 19Q-1 25-13 19Z','brass')+l('M-7-7 -6 15M4-9 4 14','#ffe683',2.4)+
 p('M-16 13Q0 17 14 13V18Q0 24-16 18Z','metal',2)+
 p('M-17-12C-26-18-14-26-8-22Q-3-33 9-24C23-25 23-9 14-10Q8-13 6-7T-1-12Q-10-19-9 0Q-16 4-17-12Z','bone')
const note=p('M-6 10V-19L17-24V4Q13 17 3 9Q-1 1 11-2V-16L0-13V12Q-6 23-15 17Q-20 8-6 10Z','sun',2)
const bell=e(0,-17,5,'sun')+p('M-19 8Q-15-17 0-15Q16-16 19 8Z','sun')+l('M-11 2Q-8-8-3-8',light,3)+p('M-23 7H23V15H-23Z','brass')+e(0,11,5,'ruby',5,1.5)
const ticket=p('M-15-25H15V26L10 22 4 26-2 22-8 26-15 22Z','bone')+l('M-8-13H9M-8-5H5M-8 3H8','#91503c',3)+g(4,13,.7,7,gem())
const chairs=p('M-16-27 Q0-36 16-27L13 14H-13Z','wood')+p('M-10-18H10V7H-10Z','wine')+
 p('M-16 16H15L20 34H12L10 24H-11L-13 34H-21Z','brass')+p('M-17 3H17L24 15H-24Z','hair')+g(0,-8,.6,0,spark(light))

const clock=e(0,0,26,'sun')+e(0,0,21,'night')+spin(12,l('M0-18V-15','#8deeff',2.5))+
 l('M-5-11 0 1 12-5',light,3)+e(0,0,4,'ice')
const dart=p('M-4-1 -13 14-7 11 -7 25 0 17 7 25 7 11 13 14 4 0Z','violet')+p('M0-32 -11-8 -4-10 -2 14H2L4-10 11-8Z','ice')+l('M0-24 0 5')
const page=p('M-19-24H9L19-14V23H-19Z','mist')+p('M9-24 19-14H8Z','blue',2)+l('M-12-10H1M-12-2H12M-12 6H5M-12 14H9','#365285',2)
const mirror=p('M-4 9H4V28H-4Z','brass')+e(0,-7,18,'sun',21)+e(0,-7,13,'ice',16)+l('M-8-7 2-17M-3 0 8-11',light,3)
const orbit=l('M-57 24Q-81-6-5-24T55-9Q58 8 8 21T-57 24','#82faff',3)
const thunder=p('M8-32-16 4H-4L-10 30 18-7H4Z','ice')+l('M4-19-7 0 3-1')

const drop=p('M0-17Q-23 11 0 14Q23 11 0-17Z','acid',2.1)+l('M-4 5-2-2')
const fumes=l('M-13 1C-35-5-3-17-20-27M2-3C-12-17 12-23 1-35M15 0C8-11 30-10 19-23','#b6fa58',5)
const phial=p('M-8-22H8V-6Q25 6 16 19Q0 27-16 19Q-25 6-8-6Z','mint')+p('M-17 8Q-8-4 6 4Q13 8 17 5Q22 28-14 19Z','acid',1.5)+
 e(5,9,3,light,3,0)+l('M-12 3-8-1M-5-8V-15',light,3)+p('M-11-25 11-25 9-18-9-18Z','wood')
const thorn=p('M-31 16Q-17 12-16 0L-24-9-12-6-10-17-4-9Q7-19 27-24Q6-14 0-3L11-4 0 5 5 16-6 11Q-16 24-30 27Z','leaf')+l('M-20 17Q-8 6 1-9','#beffd7',2)
const vat=p('M-27-4Q-29 28 0 29Q27 29 27-4Z','night')+e(0,-4,30,'metal',10)+e(0,-5,25,'acid',6,1.5)+g(0,16,.74,0,gem('acid'))
const canister=p('M-14-22 -8 19Q0 25 8 19L14-22Z','ice')+p('M-11-4Q0 0 11-8L7 16Q0 22-7 16Z','acid',2)+e(0,-23,14,'metal',4)

const screw=e(0,0,8,'metal')+l('M-4-4 4 4',plum,3)
const cog=c=>spin(8,p('M-4-17V-25H4V-17Z',c,2))+e(0,0,19,c)+e(0,0,12,'night')+screw
const bot=reflect(p('M-6-4 -21-15 -27-8 -21 1 -21 11 -12 7Z','metal')+l('M-19-8-17-3',light))+
 p('M-14-4-9-14H9L14-4 11 9 0 18-11 9Z','brass')+e(0,-2,10,'night')+medal(0,-2,'ice')+l('M-6 10 0 13 6 10','#fff9d1')
const swarm=many(5,i=>g((i-2)*24,-8+3*(i-2)**2,.58-0.09*Math.abs(i-2),-10*(i-2),bot))
const hive=p('M0-27 23-14V14L0 27-23 14V-14Z','brass')+p('M0-20 17-11V11L0 20-17 11V-11Z','night',2)+g(0,0,.62,0,bot)
const saw=spin(15,p('M-4-22-9-32 6-25 5-18Z','metal',1.7))+e(0,0,23,'metal')+g(0,0,.86,0,cog('brass'))
const arc=l('M-65 0 -48-6-47 4-30-13-16 6Q4-8 17 5L39-6 40 4 52-4 70 1','#6fe6fc',3)

const paw=p('M-16 13Q-18 7-6-4Q0-9 6-4Q18 7 16 13Q14 19 6 16Q0 14-6 16Q-14 19-16 13Z','wisp',2)+
 reflect(e(-6,-14,5,'wisp',7,2)+e(-17,-5,4,'wisp',6,2))
const wolf=reflect(p('M2-18 -9-16-26-30 -21-9-30 6-18 7-20 13-9 16 0 29Z','pine')+
 p('M2-6-9 1-27-6-13 12 0 27Z','wisp',1.8)+p('M-22-9 -5-5-7 0-13 0Z','sun',2))+
 p('M0-15 6 0 0 8-6 0Z','ice',1.8)+p('M-6 12 6 12 0 20Z','night',1.8)
const cairn=p('M-15-26 10-32 19-21 25 25 -22 31-23-8Z','smoke')+
 p('M-15-26-22 8-15 28-33 28-27 4-29-8Z','black')+g(0,-6,.8,-7,paw)+
 p('M-28 22-38 4-23 13-24 0-14 18Q0 9 14 22L33 4 25 23 43 23 35 33-37 34-48 24Z','leaf')
const teeth=p('M-10-24 13-22Q21 8-11 32Q-1 8-10-24Z','bone')+p('M-15-15-14-26 13-27 17-11Z','sun')+g(0,-18,.72,0,gem('wisp'))
const conifer=p('M0-35-14-11-9-11 -24 7-17 7 -33 28H33L17 7H24L9-11H14Z','pine')+p('M0-34-12-14 2-17 11-14Z','ice',1.4)
const woods=g(-42,-3,1.3,0,conifer)+g(47,-5,1.2,0,conifer)+p('M-74 26Q-11 17 74 31V45H-74Z','ice')
const bone=p('M-4-10C-18-11-10-27 0-20C10-27 18-11 4-10V10C18 11 10 27 0 20C-10 27-18 11-4 10Z','bone')
const skull=p('M-13 8Q-28 2-20-13Q0-32 20-13Q28 2 13 8L10 19H-10Z','bone')+
 reflect(p('M-16-6-3-1Q-7 9-14 4Z','night',1.5)+l('M-4 19V12',plum,2))+p('M0 2-3 8H3Z',plum,0)
const mark=e(0,0,26,'sun')+e(0,0,21,'black')+g(0,-1,.76,0,skull)
const cutlass=p('M-3 21H4V37H-3Z','wood')+p('M-5 17Q-14-10 9-37Q5-14 6 17Z','metal')+
 l('M-3 12Q-6-3 5-23',light,2)+p('M-16 12Q10 10 18 20L13 28 6 20-13 22Z','sun')
const compass=p('M0-19 4-4 19 0 4 4 0 19-4 4-19 0-4-4Z','ruby',1.6)+e(0,0,4,'sun',4,1.4)
const map=p('M-25-16-11-22 9-16 25-20 22 17 7 21 -10 17 -24 23Z','bone')+
 l('M-10-18V14M8-11V18','#b37240',1.7)+l('M-17 8-11 2 -7 5M-4 6 1 5 5-6',plum,1.8)+l('M0-10 13-5M10-15 3-2','#c52752',3)
const bladePair=reflect(g(-4,-2,1,-45,cutlass))
const riches=many(8,i=>medal(26-i*8,23+5*Math.sin(i),'sun'))

const work={
 menuBell:()=>bell,
 echoLens:()=>g(-6,2,.75,12,mirror)+g(8,-1,.78,-17,mirror),
 acidStopper:()=>g(-3,0,.92,-20,phial)+g(13,11,.7,12,drop),
 hivePin:()=>g(0,0,.96,0,hive),
 boneChime:()=>g(0,0,1.04,-44,bone)+g(8,7,.7,0,bell),
 inkMap:()=>map+g(-10,1,.48,18,mark),
 tableRap:()=>board+g(-28,3,.8,-21,mug)+g(17,-4,1.21,17,mug)+l('M-7 9-21-19-7-12-4-31 2-12 9-16Z','#ffd75b',3),
 extraSeat:()=>g(-31,5,.82,-7,chairs)+g(12,-3,1,7,chairs)+g(39,7,.9,11,mug),
 singAlong:()=>g(-36,10,.88,-20,note)+g(32,-13,.88,20,note)+g(-4,8,1.22,-7,mug)+g(1,-29,.61,20,spark('sun')),
 houseRound:()=>board+g(-33,4,.83,-28,ticket)+g(25,-3,.96,19,ticket)+g(0,7,1.18,7,bell),
 openMic:()=>reflect(g(-36,-9,.76,-27,note))+g(-2,3,1,19,p('M-6 0H6L4 36H-4Z','brass')+e(0,-13,15,'metal',21)+l('M-11-22H9M-14-14H14M-12-6H10',plum,3)+g(0,13,.61,0,gem())),
 lastCall:()=>board+reflect(g(-33,6,.94,-13,mug))+shine('sun',g(0,-6,1.16,0,bell))+g(0,-27,.67,0,gem()),
 rewoundDart:()=>orbit+g(-18,10,.87,13,clock)+g(8,-3,1.44,53,dart),
 doubleTake:()=>g(-14,-4,1.22,15,mirror)+g(13,5,1.18,-22,mirror)+g(28,-16,.62,0,spark(light)),
 echoNote:()=>g(-16,-4,1.07,-23,page)+g(11,5,1.12,12,page)+g(15,8,.77,23,clock),
 clockTrace:()=>g(-2,-3,1.47,-12,clock)+g(-28,8,.96,-25,page)+g(27,8,.88,33,page),
 mirrorPage:()=>orbit+g(0,-2,1.41,12,page)+g(7,3,.88,-24,mirror)+g(-17,5,.82,8,spark('ice')),
 timeReverb:()=>reflect(g(-42,-9,.64,9,clock))+g(0,5,1.29,-10,clock)+g(0,0,1.31,7,thunder)+arc,
 acidTip:()=>g(-2,4,1.4,0,thorn)+g(35,-5,.93,21,drop)+g(-28,-19,.72,-19,drop),
 acidApron:()=>p('M-16-24Q0-48 16-24L12-16 27 28Q0 36-26 28L-12-17Z','leaf')+p('M-8-24Q0-35 8-24V-19H-8Z','night')+p('M-16 6Q0 13 16 6V22H-16Z','wood')+g(-6,1,.96,15,gem())+g(24,-9,.76,26,phial),
 rustFog:()=>g(-17,-9,.82,15,cog('brass'))+g(27,0,1,11,cog('brass'))+g(-6,6,1.16,48,canister)+g(1,8,1.24,29,fumes),
 glassThorns:()=>reflect(g(-15,0,1.05,29,thorn))+g(0,-6,1.66,0,drop)+g(0,7,.78,0,gem('ice')),
 rubyAlembic:()=>g(-27,-9,.88,-35,phial)+g(21,-10,1.3,12,gem())+g(0,5,1.12,0,vat)+g(-6,-11,.86,0,gem()),
 royalWater:()=>shine('acid',g(-8,0,1.33,-18,phial))+g(26,3,.91,23,skull)+g(9,-21,.64,19,drop),
 sparkNest:()=>g(0,14,1.09,0,cog('brass'))+swarm+g(0,11,.95,0,bot),
 copperCloud:()=>reflect(g(-35,-15,.69,21,bot))+p('M-26-18Q0-8 26-18Q28 20 0 34Q-28 19-26-18Z','metal')+g(0,4,.83,0,bot),
 swarmCutter:()=>arc+g(-7,-3,1.12,19,saw)+g(26,3,1,10,bot),
 hivePress:()=>reflect(g(-30,13,.94,0,hive))+g(0,-10,1.09,0,hive)+g(1,14,.67,0,bot),
 orbitDump:()=>orbit+reflect(g(-42,-10,.9,-25,bot))+g(-8,5,1.12,5,thunder)+g(20,-3,.94,7,thunder),
 hiveMother:()=>g(0,17,.97,0,swarm)+g(0,-11,1.71,0,bot)+arc,
 stoneFang:()=>g(-22,8,.9,-12,cairn)+g(14,-2,1.12,20,teeth)+g(32,-26,.72,0,spark('wisp')),
 burialHill:()=>woods+g(0,2,1.06,5,cairn),
 tracksHome:()=>woods+g(-37,18,.84,30,paw)+g(-10,-2,.59,22,paw)+g(19,-13,.54,40,paw)+g(45,-25,.34,65,paw),
 carvedPaw:()=>g(-29,-4,.79,-20,teeth)+g(34,8,.74,26,teeth)+g(0,3,1.53,7,paw),
 winterDen:()=>woods+g(-10,-4,1.05,0,wolf)+g(18,12,.84,10,wolf)+g(0,-23,.72,0,spark('sun')),
 ancientHunt:()=>reflect(g(-36,6,.92,-14,wolf))+g(0,-4,1.18,0,wolf)+g(0,-25,.88,0,gem('sun')),
 inkBolt:()=>g(-18,7,1.23,-20,map)+g(12,-3,1.2,45,dart)+g(19,-7,.67,0,mark),
 watchBill:()=>g(0,0,1.35,-7,page)+g(-5,-4,.92,-7,skull)+riches,
 doubleCross:()=>bladePair+g(0,3,.51,0,mark),
 bloodPrice:()=>g(-12,-6,1.26,-18,mark)+riches+g(27,-5,.98,20,gem()),
 deadLetter:()=>g(0,0,1.46,12,map)+g(21,3,.84,16,compass)+g(-20,-2,.67,0,skull),
 lastVerdict:()=>rays('ruby')+g(0,-1,1.17,0,bladePair)+g(0,1,.93,0,mark)+g(0,18,.7,0,gem())
}
export const fifthArt=id=>work[id]?.()
