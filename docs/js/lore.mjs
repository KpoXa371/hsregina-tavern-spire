export {cardLore,relicLore,bossLore} from './flavor.mjs'
export {sceneArt}

let counter=0
const repeat=(amount,fn)=>Array.from({length:amount},(_,i)=>fn(i)).join('')
function sceneArt(id){
 const colors={
  cellar:['#201127','#893347','#f4ac53','#ffdf89'],
  forge:['#240d29','#aa394e','#ff8848','#ffe190'],
  citadel:['#0b1c42','#4d61a1','#95dbfc','#e4fbff'],
  vault:['#180b35','#7130a0','#dd76fb','#ffe892']
 }[id]
 const [dark,mid,hot,bright]=colors,tag='chap'+counter++
 const path=(d,c=dark,l='none',w=1)=>`<path d="${d}" fill="${c}" stroke="${l}" stroke-width="${w}"/>`
 const circle=(x,y,r,c,l='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${l}" stroke-width="${w}"/>`
 const group=(t,v)=>`<g transform="${t}">${v}</g>`
 const glow=(x,y,r)=>circle(x,y,r,`url(#${tag}lit)`)
 const star=(x,y,s,c)=>group(`translate(${x} ${y})scale(${s})`,path('M0-6 1-1 5 0 1 1 0 6-1 1-5 0-1-1Z',c))
 const rays=(n,x,y,body)=>repeat(n,k=>group(`rotate(${360*k/n} ${x} ${y})`,body))
 function gear(x,y,r){
  return group(`translate(${x} ${y})scale(${r/40})`,
   rays(12,0,0,path('M-6-43H6L8-32H-8Z',dark))+
   circle(0,0,30,'none',dark,12)+circle(0,0,31,'none',hot,1)+
   rays(6,0,0,path('M-4-27H4L3 0H-3Z',dark))+circle(0,0,11,dark,hot,1)+circle(0,0,5,mid))
 }
 function windows(x,y,n){
  return repeat(n,i=>path(`M${x+i*6} ${y}v-6q1.5-4 3 0v6Z`,i%3?bright:hot))
 }
 const lamp=(x,y)=>group(`translate(${x} ${y})`,
  path('M0-90V0','none',dark,2)+glow(0,0,33)+path('M0-12-8-4-5 8 0 12 5 8 8-4Z',hot,dark,2)+
  path('M0-7-4-2-2 6 0 8 2 6 4-2Z',bright)+star(0,0,1.9,'#fff5b4'))
 const skies=repeat(68,i=>circle((i*71)%320,2+(i*29)%99,.25+i%4*.25,i%3?bright:hot))
 const mountains=path('M0 64 34 31 48 45 68 29 99 57 115 45 178 79 218 30 234 43 255 20 279 56 319 34V140H0Z',mid)
 const side=path('M0 0H160Q63 23 62 70V120H0Z',dark)+path('M9 115V69Q9 20 90-4M41 115V60Q49 22 128-4','none','#793745',6)+
  path('M55 108V75Q58 22 159 0','none',hot,1)+path('M31 51H67L60 61H40Z','#6e3540',dark,2)+lamp(47,64)
 const barrel=(x,y,s)=>group(`translate(${x} ${y})scale(${s})`,
  path('M-14-18H14Q21 0 14 18H-14Q-21 0-14-18Z','#703440',dark,2)+
  path('M-9-16Q-15 0-9 16M0-16V16M9-16Q14 0 9 16','none','#a95439',2)+
  path('M-16-13H16V-8H-16ZM-16 8H16V13H-16Z','#533049',dark,1.5))
 const towers=(x,y,n)=>group(`translate(${x} ${y})scale(${n})`,
  path('M-12 57V0H12V57',dark)+path('M-15 0 0-34 15 0Z',mid,dark,2)+path('M-16-2 0-35-7-5 12-5 15 0H-16Z',bright)+
  windows(-7,15,3)+windows(-7,30,3)+path('M0-33V-44L12-41 0-38',hot,hot,1))
 const floor=path('M0 109H320V140H0Z','#1b102d')+repeat(11,n=>path(`M${60+n*20} 109  ${-340+n*100} 140`,'none',mid,1.4))+
  repeat(4,i=>path(`M0 ${110+i*i*3}H320`,'none','#a5638766',1))
 let scene=''
 if(id==='cellar'){
  scene=repeat(5,i=>group(`translate(${67+i*47} 0)`,path('M-22 110V64Q-22 31 0 22Q22 31 22 64V110Z',dark,'#5d243b',5)+
   path('M-17 107V59Q-17 42 0 31Q17 42 17 59V107Z',mid)+path('M-2 30V105M-18 60H18M-18 79H18','none',dark,4)))+
   lamp(114,45)+lamp(206,45)+side+group('translate(320 0)scale(-1 1)',side)+floor+
   barrel(16,96,1.22)+barrel(44,103,.88)+barrel(290,96,1.45)+barrel(317,107,.77)+
   path('M86 98H231L250 108H66Z','#b85b42',dark,2)+path('M66 109H250V115H66Z','#5d2a3b')+
   repeat(6,i=>path(`M${102+i*19} 102l4-13h12l-3 13Z`,'#332041',hot,.8))
 }else if(id==='forge'){
  scene=repeat(9,i=>{const x=i*38,y=i*31%49+27
   return path(`M${x} 117V${y}h19v72l21-12v30Z`,dark)+windows(x+2,y+22,3)+glow(x+9,y,22)+path(`M${x-4} ${y}h27v4h-27Z`,hot)})+
   path('M0 19H320M0 26H320M0 8H320','none',dark,4)+gear(264,44,55)+gear(190,72,29)+gear(48,49,44)+floor+
   path('M0 90Q60 120 132 108T320 96V105Q205 117 141 117T0 100Z','#c84e38',hot,2)+gear(5,119,42)+gear(303,111,43)
 }else if(id==='citadel'){
  scene=skies+mountains+glow(173,41,68)+circle(173,41,24,bright)+
   towers(67,72,1.12)+towers(106,45,.8)+towers(128,74,.86)+towers(155,35,.75)+towers(170,69,1.08)+
   towers(204,45,.88)+towers(228,71,1)+towers(271,72,.72)+
   path('M0 96 65 84 96 101 153 89 198 110 236 84 320 95V140H0Z',dark,bright,3)+
   repeat(12,i=>group(`translate(${i<6?i*14:216+i*8} ${104+i%4*6})`,path('M0-43-13-21-6-23-19-9-11-11-24 10H24L11-11 19-9 6-23 13-21Z','#19204a',hot,1)))+floor
 }else{
  scene=skies+circle(160,70,62,'#1f113c',hot,1)+circle(160,70,53,'none',bright,1)+
   rays(24,160,70,path('M160 4 163 11 160 19 157 11Z',hot))+
   rays(8,160,70,path('M160 20 169 68 160 120 151 68Z','none','#945bc8',.8))+
   circle(160,70,27,mid,hot,2)+glow(160,70,42)+star(160,70,3.8,bright)+
   repeat(8,i=>group(`translate(${i<4?i*23:161+i*22} ${18+(i*29)%59})rotate(${i*69})`,path('M-9-14H9V14H-9Z',dark,hot,1.4)+star(0,0,1.6,bright)))+floor
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 320 140" preserveAspectRatio="xMidYMid slice"><defs>
 <linearGradient id="${tag}sky" x2="0" y2="1"><stop stop-color="${dark}"/><stop offset=".46" stop-color="${mid}"/><stop offset=".79" stop-color="${hot}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
 <radialGradient id="${tag}lit"><stop stop-color="${bright}"/><stop offset="1" stop-color="${hot}" stop-opacity="0"/></radialGradient></defs>
 <rect width="320" height="140" fill="url(#${tag}sky)"/>${scene}
 ${repeat(25,i=>star((i*43)%316+2,5+(i*37)%109,.16+(i%6)*.08,bright))}</svg>`
}

