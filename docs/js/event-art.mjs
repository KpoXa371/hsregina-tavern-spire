import {cardArt} from './art.mjs'
import {EVENTS} from './content.mjs'

const originals={altar:'toast',wheel:'raffle',coupon:'scam',chat:'shout',jukebox:'gong',library:'library',banquet:'feast',dealer:'allin',coins:'goldleaf',portal:'rift',blacksmith:'hammer',ice:'frostbite',frog:'flask',quill:'read',sub:'banner',moon:'tick',cake:'supper',auction:'gem'}
const ink='#20122f',gold='#ffd05a',ice='#6fe4ff',wine='#f24272',paper='#fff4c4',grape='#af66f4',brass='#a56242'
const p=(d,c=gold,w=3,line=ink)=>`<path d="${d}" fill="${c}" stroke="${line}" stroke-width="${w}"/>`
const ring=(r,c=gold,w=3,line=ink)=>`<circle r="${r}" fill="${c}" stroke-width="${w}" stroke="${line}"/>`
const at=(x,y,r,d,scale=1)=>`<g transform="translate(${x} ${y})rotate(${r})scale(${scale})">${d}</g>`
const orbit=(n,d)=>Array.from({length:n},(_,i)=>at(0,0,i*360/n,d)).join('')
const flare=p('M0-12 3-3 10 0 3 3 0 12-3 3-10 0-3-3Z',paper,0)
const gem=p('M-16-3-9-13H9L16-3 0 15Z',wine)+p('M-15-3H15M0-13-6-3 0 13 6-3 0-13', 'none',1.8,paper)
const token=ring(14)+ring(10,brass,2,paper)+p('M0-8 5 0 0 8-5 0Z',gold,0)
const card=p('M-15-23H15V23H-15Z',paper)+p('M-11-18H11V18H-11Z',grape,2)+at(0,0,0,flare,.85)
const hilt=p('M-4-10H4V20L0 28-4 20Z',wine)+p('M-15-7H15V1H-15Z')
const blade=p('M-7 9V-20L0-33 7-20V9Z',ice)+p('M0-30V8','none',2,paper)+at(0,10,0,hilt)
const gear=orbit(8,p('M-5-38H5L8-26H-8Z',gold))+ring(30,brass)+ring(22,ink,2,gold)
const bottle=p('M-9-22H9V-9Q34 17 10 23H-10Q-34 17-9-9Z',ice)+p('M-12 0Q-21 17-9 19H9Q21 17 12 0Q4 6-12 0',grape,1.5)+p('M-10-26H10V-18H-10Z',brass)
const feather=p('M-20 24Q-36-16 22-35L20-17 8-8 20-11Q15 16-20 24Z',paper)+p('M-30 33 11-21','none',3,brass)
const arrow=p('M-5-4V-22L0-31 6-22V-4Z',wine)
const star=orbit(4,arrow)+ring(7)
const curtain=p('M-49-33H49L34-6 44 31H-43L-32-3Z',wine)+p('M-35-32Q-35-10 0-32Q33-10 35-32L30 0 41 27H-40L-31 0Z',ink)
const mirror=p('M-24-13Q-24-42 0-41Q24-42 24-13V28H-24Z')+p('M-18-11Q-18-35 0-35Q18-35 18-11V22H-18Z',ice,2)+p('M-15 2 11-25M-12 14 14-13','none',4,paper)
const cup=p('M-32-5H32Q29 36 0 36Q-29 36-32-5Z',brass)+p('M-38-11H38V-3H-38Z',gold)
const scroll=p('M-34-25H28Q18 0 29 24H-34Q-24-2-34-25Z',paper)+p('M-37-29H-26V31H-37ZM23-29H34V31H23Z',brass)+p('M-16-12H15M-16-4H16M-16 4H5','none',3,brass)
const emblems={
 mirrorHall:at(-29,4,-21,mirror,.74)+at(29,4,21,mirror,.74)+mirror+at(13,-6,0,flare),
 gladiator:at(0,0,-45,blade,1.1)+at(0,0,45,blade,1.1)+at(0,15,0,token),
 fortune:ring(37)+ring(31,grape)+orbit(8,p('M0 0 1-30 14-27Z',wine,1.8))+at(0,0,19,token)+p('M-8-43H8L0-26Z',paper),
 barter:at(-22,-7,-13,card,1.15)+at(13,0,12,card)+at(32,22,0,token)+at(8,20,7,token),
 brewer:at(-20,-2,-23,bottle,1.18)+at(19,1,16,bottle,1.18)+at(-3,-25,0,flare),
 stewPot:at(11,-16,30,card)+p('M-17-13Q-27-23-18-34','none',3,paper)+cup+at(0,13,0,flare),
 trapdoor:p('M-48 23-26-10H32L48 23Z',brass)+p('M-35 17-20-4H23L35 17Z',ink)+p('M-33-4-41-36H42L34-4Z',brass)+p('M-20-8-24-33M-6-8-7-33M10-8 11-33M24-8 27-33','none',2,ink)+at(3,5,0,token),
 exchange:at(-26,5,-12,token,1.34)+at(24,7,12,gem,1.45)+p('M-38-18Q0-47 30-23L29-34 45-18 25-13 30-20Q0-36-38-18Z',paper,1.5),
 menu:at(-5,3,-7,scroll)+at(22,1,-7,feather,.97),
 transmute:gear+at(-13,3,-14,card,.85)+at(15,-3,11,card,.85)+at(0,0,5,flare),
 forgeFire:cup+p('M-22 4Q-31-12-10-28L-9-15Q3-19 2-38Q28-23 23 7Z',wine)+p('M-10 2Q-8-14 3-16L12 2Z',gold,1)+at(1,17,0,gem),
 blackMarket:curtain+at(-13,7,0,token)+at(12,6,0,gem)+at(19,-12,0,flare,.6),
 contract:scroll+at(10,8,2,ring(13,wine)+at(0,0,0,flare,.63))+at(28,-14,-12,feather,.8),
 salvage:at(-19,0,-20,gear,.86)+at(23,9,17,gear,.64)+at(-17,5,-10,token),
 drone:p('M-31-1-42-9M31-1 42-9M0-11V-27M-55-11H-29M29-11H55','none',5,ink)+at(0,-29,0,ring(6,wine))+p('M-30-13H30V20H-30Z',gold)+p('M-23-6H23V12H-23Z',ink)+at(-10,1,0,ring(4,ice,0))+at(10,1,0,ring(4,ice,0)),
 press:at(0,15,-9,card)+p('M-36 29V-24H36V29H26V-14H-26V29Z',brass)+p('M-10-32H10V-8H20V0H-20V-8H-10Z'),
 magnet:p('M-34-32H-12V5A12 12 0 0 0 12 5V-32H34V5A34 34 0 0 1-34 5Z',wine)+p('M-34-32H-12V-15H-34ZM12-32H34V-15H12Z',ice)+at(0,-19,0,flare,.8),
 quartz:p('M-30 34-10-34H10L30 34Z',brass)+p('M-19 25-3-26H3L18 25Z',paper)+p('M0 24 23-26','none',4,ink)+at(16,-9,22,gem,.75),
 puppet:curtain+p('M-14-23-12-5M14-23 12-5M0-29V-11','none',1.5,paper)+at(0,5,0,ring(16,paper)+at(-6,0,0,ring(3,ink,0))+at(6,0,0,ring(3,ink,0))+p('M-6 6Q0 12 6 6','none',2)),
 cathedral:p('M-38 34V-8L-26-27-14-8V-22L0-40 14-22V-8L26-27 38-8V34Z',ice)+p('M-11 34V11Q0-12 11 11V34Z',ink)+at(0,-14,0,flare),
 obelisk:p('M-13 27-10-18 0-41 10-18 13 27Z',grape)+p('M0-41V27L-13 27-10-18Z',ice,1.5)+p('M-23 24H23L30 36H-30Z',brass)+at(0,1,0,gem,.75),
 echo:at(-27,4,-13,card,.84)+at(27,4,13,card,.84)+card+at(0,-32,0,flare,.6),
 snowglobe:at(0,-5,0,ring(33,ice)+star)+p('M-25 21H25L32 36H-32Z',brass)+at(-19,-24,0,flare),
 duet:at(-19,-1,-11,mirror,.92)+at(19,-1,11,mirror,.92)+at(0,16,0,gem),
 pawn:at(0,0,0,star,1.26)+at(-26,11,0,token)+at(26,11,0,token)+p('M-40-4H40','none',5,gold),
 compass:ring(38)+ring(32,ink)+at(0,0,22,star)+at(0,0,67,star,.72)+ring(4,ice),
 firebird:at(0,0,10,feather,1.14)+at(-2,-2,0,gem,.84)+at(-22,-27,0,flare)
}
export function eventArt(id){
 if(originals[id])return cardArt(originals[id])
 const {act,rare}=EVENTS[id]
 const hue=['','#853049','#a64431','#435497'][act]
 const rays=orbit(18,p('M-5-34 3-104 15-104Z',rare?'#ffde72':'#f1aeff',0))
 return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 160 100" stroke-linejoin="round" stroke-linecap="round">
 <rect width="160" height="100" fill="${hue}"/><g transform="translate(80 50)">
 <g opacity=".19">${rays}</g>${ring(44,'#170d344d',.9,rare?gold:'#c5a6ed')}
 ${emblems[id]}${at(-55,18,0,flare,.68)}${at(58,-16,0,flare,.7)}${at(51,-29,0,flare,.3)}
 </g></svg>`
}

