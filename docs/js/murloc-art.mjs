// Портрет 240 × 300, предметы 64 × 64. Начало координат миниатюры — в центре карты.
export function murlocArt({
 gallery,p,f,l,e,at,pair,repeat,wheel,stars,jewel,ink,ivory,glint,gold,aura,baseShadow
}){
 const sea='#4fffe1',foam='#cefffa',coral='#ff7354'
 const pearl=(x,y,r,c='mist')=>e(x,y,r,c,2)+e(x-r*.32,y-r*.35,r*.26,glint,0)
 const bubble=(x,y,r)=>e(x,y,r,'#82fff83d',1.8,sea)+l('M'+(x-r*.65)+' '+y+'q0 '+(-r*.6)+' '+(r*.6)+' '+(-r*.65),glint,1.7)
 const bubbles=bubble(-46,-18,8)+bubble(-37,-31,4)+bubble(49,20,6)+bubble(43,31,3)
 const surf=p('M-65 21C-31 31-31-48 21-32Q40-26 35-6Q25-20 14-7Q5 17 64 12Q30 48-21 26Q-49 38-65 21Z','blue',3)+
  p('M-51 17Q-28 11-21-19C-14-48 42-48 36-4Q28-23 13-9Q13-18 17-21Q0-17-1 0Q-7-8-5-14Q-23 10-51 17Z','wisp',2)+
  l('M-11-29Q6-42 22-32M23 2Q35 11 53 5M-10 13Q8 31 37 23',foam,3)
 const conch=p('M-29 17Q-12 9-16-5L-20-18-9-13Q-5-21 3-19L10-27 13-17Q23-15 24-5L30 0 23 5Q17 22-2 17L-23 25Z','bone',3)+
  p('M-26 19Q-2 12-10-3Q-14-17 1-17Q18-19 18-3Q17 9 6 9Q-3 9-3 0Q-2-9 7-5Q11-2 7 2Q2 2 4-1Q1 3 6 4Q13 5 13-4Q10-13 1-11Q-8-9-5-3Q2 11-16 20Z','hair',1.6)+
  l('M-14 16-10 20M-6 13-2 17M3 12 4 17M13 10 16 13M18 5 22 6','#9a3847',2)+
  p('M-30 15-24 13-17 23-22 28Z','sun',2)+stars([[10,-14,5]])
 const coralArm=p('M-3 23Q-4 14-5 5Q-19 3-19-9Q-18-13-15-11Q-13-3-7-3L-9-20Q-5-26-2-21L1-10Q6-12 7-18Q12-20 12-15Q12-7 2-4L3 6Q10 4 14-4Q19-6 19-1Q18 9 4 14L4 23Z','red',2.4)+
  l('M-6-19-4-10M-2-1 0 10M10 6 15 1','#ffc27e',2.5)
 const diadem=pair(at(27,0,.81,coralArm,18)+at(11,-5,.81,coralArm,3))+
  p('M-42 3-18 9 0-7 18 9 42 3 37 20 0 23-37 20Z','sun',3)+
  pair(l('M8 16 33 12',ivory,3)+pearl(25,11,4,'wisp'))+jewel(0,10,13,'ruby')+pearl(0,-16,7)
 const prongs=p('M-5 28V18Q-28 9-25-14L-32-12-24-36-12-14-18-16Q-15 2-5 4V-23L-12-20 0-49 12-20 5-23V4Q15 2 18-16L12-14 24-36 32-12 25-14Q28 9 5 18V28Z','sun',3.3)+
  pair(l('M23-27 22-17M21-8Q19 3 12 6',ivory,2.4))+l('M0-38V-9',ivory,3)+
  p('M-8 19H8V27H-8Z','brass',2.4)+jewel(0,10,11,'wisp')
 const fin=p('M34-14Q50-27 76-25L63-10 75-7 62 4 67 11 41 16Z','hair',3.4)+l('M45-3 60-16M48 5 63-4M47 11 57 8',gold,2.4)
 const eye=at(26,-9,1,e(0,0,20,'leaf',3.4,ink,23)+e(-2,1,16,'sun',2.8,ink,18)+e(-5,3,10,ink,1,ink,13)+
  e(-8,-3,4,glint,0)+e(-2,7,2.2,glint,0)+l('M7-10Q12-5 11 1',ivory,2.3),9)
 const face=pair(fin)+p('M-45-11Q-51-36 0-36T45-11Q54 8 40 22Q29 36 0 36T-40 22Q-54 8-45-11Z','wisp',3.5)+
  pair(eye+l('M10-20 28-29M25-27 32-31',ink,3.8))+
  p('M-45 8Q-45-1-28 6Q-13 12 0 8Q13 12 28 6Q45-1 45 8Q36 38 0 37Q-36 38-45 8Z','mint',3.1)+
  p('M-36 11Q-2 22 36 10Q25 32 0 31Q-25 32-36 11Z','wine',2.6)+f('M-17 27Q0 17 18 26Q1 34-17 27Z',coral)+
  pair(p('M16 15 24 13 19 23ZM6 16 13 15 10 21ZM28 20 31 12 33 17Z','bone',1.45)+
   l('M5 5 7 1',ink,2.4)+e(41,1,2.3,foam,0)+e(36,5,1.8,foam,0))
 // Вождь держит трезубец обеими руками. Ближнее плечо и загнутый назад гребень
 // образуют силуэт слева, силуэт оружия остаётся свободным справа.
 const deep='#072233',light='#7af9db',edge='#ffd98b',rust='#702137'
 const cape=p('M120 111C39 112 43 171 8 190L23 186Q12 221 5 227L23 224L6 255Q73 254 114 226L174 240L159 208L192 213Q159 183 165 143Z','#092134',3.8)+
  f('M100 121Q41 140 18 215L37 207 18 245Q60 239 91 215L46 224Q73 189 100 121Z','#0a5d6b')+
  f('M97 127Q75 183 26 230L48 223 19 246Q82 228 115 148Z','#132b49')+
  l('M24 216Q43 211 54 192M16 249Q64 244 81 206M160 186L178 206 161 201','#3abfae',3)+
  f('M6 249Q14 226 37 215Q27 226 27 230L51 218Q45 232 6 249Z','#58f8d3')
 const stance=p('M77 186L114 183L143 224 101 235 77 264 50 254 58 221Z','abyss',3.8)+
  p('M77 213L123 215 147 226 153 240 120 237 111 255 100 238 76 249Z','#122f3a',3.3)+
  p('M56 229L101 245 91 256 49 243Z','bronze',3)+
  p('M56 250L83 256 89 275 64 280 60 286 39 280 20 279Q27 263 49 260Z','abyss',3.6)+
  p('M19 280Q24 265 40 267L32 279ZM38 281Q42 267 55 269L51 282ZM61 285Q62 271 73 270L74 281Z','bone',2.4)+
  p('M110 201L155 190Q180 188 188 213L197 253 222 273 204 275 189 281 173 277 151 279 150 264 156 239 124 231Z','abyss',3.8)+
  f('M121 210L167 217 171 239 165 266 188 280 173 275 153 276 151 271 158 237 125 229Z','#092e42')+
  p('M146 220L158 204 184 197 196 219 184 239 157 237Z','trident',3.2)+
  p('M149 222L166 219 182 203 194 218 188 228 182 218 172 230 156 234Z','bronze',2.3)+
  p('M154 244L194 234 198 245 152 255Z','bronze',2.8)+
  l('M157 247L189 239M168 210L181 205',ivory,2.4)+
  p('M175 278Q177 266 187 265L194 282ZM196 278Q195 265 203 265L214 278ZM205 263Q222 261 228 275L214 273Z','bone',2.5)
 const cuirass=p('M66 110L128 105Q179 126 163 167L149 197 158 218 125 239 77 214 66 173Z','abyss',4)+
  f('M74 127L158 126 165 151 136 148 129 166 94 167 119 177 144 171 134 206 81 210Z','#052e39')+
  p('M68 142L84 138Q97 148 123 143L126 158 107 169 79 160ZM127 142L158 133 157 155 133 161Z','abyss',2.4)+
  l('M91 154L101 157 112 153M135 152L145 148',light,2.3)+
  p('M103 184L150 129 161 135 118 194Z','#592339',3)+
  l('M120 177L150 141',edge,2.5)+
  p('M73 174L108 185 152 178 154 199 128 206 126 236 84 217Z','#4a2631',3)+
  p('M80 177L115 186 153 177 158 186 116 196 80 188Z','bronze',2.5)+
  l('M122 203L151 195M95 218L120 229',edge,2.2)+
  at(101,193,.87,conch,-19)
 const arms=p('M139 119Q164 116 176 139L187 167 160 193 141 180 153 157Z','abyss',3.5)+
  p('M146 128L162 120Q185 126 185 151L165 155 146 146Z','trident',3)+
  l('M161 128Q178 128 181 145',edge,3)+
  p('M35 139L71 146Q83 163 65 185L93 222 73 239Q28 215 27 186Z','abyss',4)+
  f('M29 185L68 168 60 185 78 205Q56 213 29 185Z','#09455b')+
  p('M26 195L62 171 69 183 36 208Z','bronze',3)+
  p('M33 205L65 181 87 213 62 233 44 221Z','trident',3)+
  l('M42 206L61 196 57 210 75 202',light,2.6)+
  p('M54 227L82 204 90 215 63 237Z','bronze',3)+l('M62 227L80 212',ivory,2.4)
 const pauldron=p('M20 140L8 114 37 126 28 93 58 115 63 92 81 124 85 146 66 177 25 176 10 151Z','bronze',3.8)+
  p('M11 152Q18 121 51 115Q73 116 88 143L83 157 56 172 17 166Z','shell',3.8)+
  f('M15 151Q20 137 42 129L30 151 48 165 19 162Z',rust)+
  f('M41 121Q66 112 78 132L58 125 47 131 26 131Z','#ff9359')+
  p('M14 151L34 158 59 154 85 136 89 150 70 166 43 174 14 166Z','bronze',3)+
  l('M22 159L38 165 57 161 78 148',edge,2.5)+
  l('M37 141L48 147 61 133 62 143M47 134L48 147',ivory,2.9)+
  e(22,159,3,'bronze',1.6)+e(74,154,3,'bronze',1.6)
 const crest=p('M55 75Q22 60 14 33L52 49 31 16 75 36 62 6Q90 12 103 29L101 3 132 28 152 11 151 57Z','shell',3.8)+
  f('M20 39L72 66 43 27 91 54 73 17 112 49 109 14 132 42 149 18 143 64 67 72Z',rust)+
  l('M39 22L67 45M67 11L92 33M105 9L120 27','#ffb768',2.7)+
  p('M53 88L15 69 28 90 5 88 29 109 22 119 63 116 88 89ZM145 67L176 51 165 73 182 73 152 102Z','shell',3.5)+
  l('M22 78L53 98 18 94M32 111L52 104M169 61L154 81',edge,2.6)+
  e(38,113,8,'none',3.7,'bronze',12)
 const crown=p('M58 67L43 34 71 50 69 26 91 45 102 20 115 44 137 33 134 49 161 35 154 62 118 70Z',rust,3.8)+
  p('M67 52L55 32 57 20 62 32 69 34 71 20 76 24 78 35 85 32 85 41 75 55ZM129 52L135 21 141 28 142 37 152 33 151 43 138 53Z','shell',2.8)+
  p('M58 63Q44 54 46 28Q56 49 75 49L79 64ZM126 52Q148 48 158 24Q159 47 145 59Z','bone',2.8)+
  p('M51 53L85 54 112 44 129 53 154 44 154 59 129 71 74 68 56 74Z','bronze',3.6)+
  l('M58 60L84 61 102 55M130 58L146 52',ivory,2.4)+
  p('M100 55L108 30 126 51 116 75Z','bronze',2.8)+jewel(113,54,10,'shell')
 const skull=p('M51 78Q59 51 118 53Q153 45 159 73Q168 92 150 111L144 131Q126 149 83 136L57 115 46 95Z','abyss',3.9)+
  f('M54 81L90 91 115 104 146 89 156 70 160 88 145 119 124 132 81 121 56 108Z','#034255')+
  p('M68 115Q70 101 112 100L122 92 138 97 158 98Q172 104 161 117L151 135 129 144 91 139 75 131Z','abyss',3.4)+
  f('M77 116L91 126 126 133 152 124 161 112 149 133 127 141 93 136 79 129Z','#184054')+
  l('M107 123L124 120 141 121M62 99L69 103','#43c2a3',2.6)+
  // Рот сомкнут. Две пары клыков выходят из нижней челюсти.
  p('M78 120L99 108 124 105 145 104 163 112 143 110 124 111 99 114Z',deep,1.9)+
  p('M86 123Q77 117 82 98Q87 112 100 117L102 122Q96 126 86 123ZM146 116Q154 107 157 93Q164 108 156 118Z','bone',2.5)+
  p('M104 112L110 120 114 111ZM135 110L141 117 144 110Z','bone',1.8)+
  l('M115 103L118 100M132 100L134 102',deep,2.9)+
  l('M72 91L68 98 70 99 66 109M61 96L70 101','#feab77',2.1)
 const glare=p('M64 76L115 89Q106 104 87 100Q68 98 64 76ZM130 87L154 70Q155 98 136 96Z','#ff7721',3.2,deep)+
  f('M72 81L111 90Q87 108 72 81ZM133 88L152 76Q147 99 133 88Z','#ffdc3f')+
  f('M80 84L105 91Q90 101 80 84ZM136 88L150 80 144 91Z','#fff7a4')+
  f('M96 85L101 87 100 97 95 92ZM144 80L148 78 145 91 142 87Z',deep)+
  p('M49 63L82 68 119 85 115 92 74 81 57 78ZM125 84L143 65 165 54 153 77 131 91Z','abyss',3.7)+
  l('M56 68L81 72 103 82M135 81L151 67',light,2.8)+
  f('M115 73L121 79 126 70 127 86 120 94 114 87Z','#0a5a55')
 const grip=p('M-16-9Q-14-18-6-15L10-14Q19-12 15-6Q21-2 15 3Q18 10 11 12L2 15-8 12Q-19 9-16-9Z','abyss',3.3)+
  p('M-18 2L-15-9Q-10-19 4-10L4-5-6-3-7 6Z','abyss',2.6)+
  l('M3-6L15-6M1 3L15 3M5 10L10 11',deep,2.1)+l('M-11-8L-5-10M7-10H11',light,2)
 const lance=at(184,150,1,
  p('M-5-4H5V181L0 193-5 181Z','trident',3)+l('M-2 0V180',edge,2.5)+
  p('M-7 62H7V77H-7ZM-7 154H7V168H-7Z','bronze',2.5)+
  at(0,0,.79,p('M-6 15V4Q-31-5-27-33L-35-27-27-55-15-33-20-34Q-19-13-6-11L-6-36-14-30 0-73 14-30 6-36 6-11Q20-13 20-34L15-33 27-55 35-27 27-33Q31-5 6 4V15Z','trident',3.4)+
  f('M0-69V-9L-4-40-10-35ZM-27-51L-28-38-33-31ZM27-51L27-36 19-35Z',foam)+
  p('M-26-17L-8-6 0-19 8-6 26-17 22-4 9 5 8 16-8 16-9 5-22-4Z','bronze',2.5)+
  jewel(0,-2,10,'wisp')+l('M-6 10H6M-21-9L-11-3M21-9L11-3',ivory,2)+
  e(0,-68,12,'#57efeda6',0)+stars([[0,-68,15],[-27,-55,6],[27,-55,6]],foam)),47)
 const portrait=aura('#69c9a0',-8)+baseShadow+cape+stance+arms+cuirass+crest+pauldron+skull+crown+glare+
  lance+at(165,168,1.13,grip,35)+at(94,235,1.15,grip,46)+
  f('M9 262Q42 291 104 274L88 284Q143 285 175 269L165 279Q209 283 234 255Q225 282 178 289L190 281Q125 299 44 286L54 281Q26 279 9 262Z','#07989b')+
  l('M10 263Q42 290 100 275L90 283Q143 285 173 270M172 285Q211 290 234 255',light,2.7)+
  bubble(16,182,6)+bubble(9,170,3)+bubble(209,207,6)+bubble(219,192,3)+stars([[178,42,7],[20,65,6],[207,243,8]],edge)
 // Снасти и обитатели отмели. В маленьких рисунках оставляем крупный силуэт и тёмный контур.
 const rim=(d,c=gold,w=5)=>l(d,ink,w+4)+l(d,c,w)
 const shine=stars([[-41,-25,9],[38,-14,8],[29,27,6]])
 const sail=p('M-29 17Q-5-7-8-30L4-21 12-29 18-14 27-16 29 17Z','hair',3)+
  l('M-14 12-4-10M-5 12 9-15M7 13 18-7M17 11 25-7',ivory,2.1)
 const fry=(c='wisp')=>p('M-9-5-19-19 8-11 0-3Z','red',2)+
  p('M-35-16-18-6Q12-28 33-1Q14 24-18 6L-35 16-30 0Z',c,2.6)+
  p('M0 0-19 12-13 1Z','hair',1.8)+l('M5-11Q-2 2 6 12M-18-4-12-6',ink,2)+pearl(15,-3,6,'sun')+e(16,-3,3,ink,0)+l('M19 5 26 3',ink,2)
 const scout=at(0,0,.79,face)+p('M-30-20Q-2-55 27-21L13-16-5-24-24-14Z','red',3)+
  p('M15-22 46-37 34-21 48-16 23-14Z','red',3)+jewel(2,-24,8,'sun')
 const barrel=c=>p('M-23-23Q-32 0-23 27Q0 37 23 27Q32 0 23-23Z',c,3)+
  l('M-12-18Q-16 6-10 29M0-15V31M13-17Q17 2 11 28',ink,2)+
  rim('M-25 16Q0 24 25 16M-25-10Q0-3 25-10','#99d4e4',5)+e(0,-23,23,'night',3,ink,7)
 const roe=pair(pearl(12,-2,7,'red')+pearl(7,-12,6,'hair'))+pearl(1,1,7,'sun')
 const shrimp=p('M-14 8C-5 25 14 9 9 0Q7-6-3-4L-11 7-25 4-20-10C-13-34 25-26 24-3C22 23-9 31-20 12L-27 21-26 9-18 2Z','hair',2.7)+
  l('M-16-5Q-35-7-25-19Q-19-27-6-17M-17 1Q-34 6-31-9',ivory,1.8)+
  l('M-7-19-3-7M4-21 2-7M15-16 7-6M21-8 12-3M22 1 12 2M17 10 11 8M9 17 6 13',ink,2)+pearl(-14,-7,4,'night')
 const hook=rim('M-5-17V6C-5 30 25 21 21 2',gold,6)+p('M25 7 19-9 11 6 19 3Z','sun',2)+
  e(-5,-19,7,'sun',2.3)+e(-5,-19,2.7,'night',1)
 const floats=rim('M0-34V35',ivory,4)+e(0,0,13,'mist',2.8,ink,20)+
  p('M-13 0Q-12 20 0 20Q13 19 13 0Z','red',2.3)+l('M-6-9V6',glint,2.6)+pearl(0,-31,5,'ruby')
 const baitBox=p('M-27-18H27L24 19H-24Z','wood',3)+p('M-28-19H28V-8H-28Z','sun',2.4)+
  l('M-16-17V17M16-17V17',ink,3)+at(0,3,.43,fry('mint'))
 const whistle=p('M-26-10H11A14 14 0 1 1-3 4H-26Z','brass',3)+
  e(10,4,12,'sun',2.5)+e(10,4,4,'blue',2)+p('M-11-10H-4V-5H-11Z','night',2)+l('M-22-5H-17',ivory,2.5)
 const comb=repeat(5,i=>at((i-2)*10,Math.abs(i-2)*4,1,p('M-6 12 0-29 6 12Z','acid',2),12*(i-2)))+
  p('M-27 8Q0 1 27 8L23 22Q0 15-23 22Z','red',2.5)+jewel(0,12,8,'mint')
 const mask=pair(p('M0-10 27-21 23 4 4 17 0 8Z','leaf',3)+p('M4-3 20-9 13 3 6 5Z','acid',2)+l('M8 10 18 2',gold,2.4))+jewel(0,-8,8,'sun')
 const idol=c=>p('M-23-22 0-16 23-22 17 13 23 24H-23L-17 13Z',c,3)+
  pair(p('M3-6 18-14 13-1 6 2Z','sun',2.6)+e(9,-5,2,ink,0))+
  p('M-11 16V9Q0 5 11 9V16Z','night',2.4)+l('M-4 10V14M4 10V14',ivory,2.4)+jewel(0,0,6,'red')
 const stone=p('M-25 11-21-9-8-19 10-17 26-4 21 16-11 21Z','metal',3)+
  p('M-19 11 2-3 9-13 24-3 20 13-9 18Z','blue',2)+l('M-13-8-8-12-1-11',glint,2.5)
 const claw=p('M-23 16Q-31-1-19-14Q-7-24 23-19L11-8-6-1 10 3 23-4Q24 16 6 21L-15 24Z','red',3)+
  l('M-19-2Q-17-13 3-14M-5 10 8 12',ivory,2.4)+p('M-23 11-5 24-22 29-34 21Z','hair',2.6)
 const crab=pair(at(34,-7,.6,claw,-37)+rim('M18 5 34 3 42 13M16 11 32 14 34 23M13 18 24 23 25 29',coral,3.8))+
  p('M-28-4Q0-30 28-4L23 11 0 23-23 11Z','hair',3)+pair(pearl(11,-9,8,'bone')+e(10,-10,4,'night',0))+
  l('M-11 5Q0 13 11 5',ink,2.7)+l('M-17 2-21-2M17 2 21-2',ivory,2.2)
 const gong=rim('M-14 16Q-10 29 0 29Q10 29 14 16',gold,5)+pearl(0,-19,8,'brass')+
  p('M-27 15C-10 9-24-19 0-17C24-19 10 9 27 15L26 21H-26Z','sun',3)+jewel(0,3,10,'wisp')+l('M-19 15H19',ivory,2)
 const relics={
  conch:at(0,0,.94,conch),baitBox,schoolWhistle:at(1,4,1,whistle,24)+l('M14-9 20-18M18-5 27-10',foam,3),
  toxicComb:at(0,2,.97,comb),brassHook:at(-5,0,1.09,hook,19)+stars([[17,-17,8]]),
  tideStone:at(0,1,1.07,stone)+at(0,2,.29,surf),shrimpPin:at(0,0,1.05,shrimp)+jewel(0,4,7,'mint'),
  gillBand:at(-15,-12,.55,fin,-5)+p('M-28-8Q3-24 26-10L22 5 29 19 12 12 3 24 6 2Q-12 2-23 10Z','red',3)+jewel(7,-2,9,'sun'),
  glassFloat:at(0,0,.77,floats,19)+bubble(15,-14,6)+bubble(-15,8,7),
  reefMask:pair(at(10,-12,.59,sail))+at(0,5,1,mask),coralIdol:pair(at(11,-11,.72,coralArm,18))+at(0,5,.95,idol('wood'))
 }
 const colors={tideSoup:'wisp',pearlRoe:'hair',foamDraft:'ice',reefSpore:'acid'}
 const symbols={tideSoup:conch,pearlRoe:at(0,5,1.2,roe),foamDraft:bubble(0,0,20)+pearl(-6,5,9),reefSpore:coralArm}
 gallery(['pine',sea,'#0c2146'],{
  murlocStrike:()=>at(0,4,.97,p('M-5 11H5V70H-5Z','wood',3)+at(0,-4,1,prongs),48)+bubbles,
  murlocGuard:()=>at(0,0,1.25,crab)
 })
 const spoon=rim('M0-39V8',gold,9)+e(0,20,19,'metal',3,ink,21)+e(0,17,14,'brass',1.8,ink,15)+l('M-10 13Q-7 6 4 7',ivory,2.5)
 const bowl=p('M-36 0H36Q31 30 0 30T-36 0Z','red',3)+e(0,0,36,'bone',3,ink,9)+e(0,1,30,'sun',2,ink,6)+l('M-31 13Q0 27 31 13',gold,3)
 const bait=at(0,3,.87,barrel('metal'))+e(0,-18,18,'acid',1,ink,5)+rim('M-9-18Q-20-36-5-36C7-36-1-22 9-25Q19-28 11-35',coral,6)
 const cleaver=p('M-8 8V-37H18L28-29V3L7 9Z','metal',3)+l('M22-26V-2L10 3',glint,3)+e(0,-30,3,'night',1)+
  p('M-8 7H7L5 39H-6Z','wood',2.7)+pearl(0,17,3,'sun')+pearl(0,32,3,'sun')
 const timer=pearl(0,0,33,'sun')+e(0,0,27,'blue',2)+wheel(12,0,0,l('M0-19V-24',ivory,2.4))+l('M-16-7 0 0V-16',ivory,3)+pearl(0,0,4,'hair')
 const plankter=wheel(6,0,0,l('M0-9Q-14-29 0-28',foam,2.5))+e(0,0,15,'mint',2.5)+e(-2,1,7,'leaf',1.8)+pearl(7,-6,3,'acid')
 gallery(['wine','#ffbd6d','#44182c'],{
  baitTin:()=>at(0,2,1.07,bait,-14)+at(-31,11,.81,hook,38),
  shrimpSkewer:()=>rim('M-52 37 53-37',gold,5)+repeat(3,i=>at((i-1)*32,(1-i)*21,.7,shrimp,23+i*82)),
  saltSlice:()=>p('M-52 5Q-24-36 28-23L53-7 39 15Q4 36-49 23Z','red',3)+
   p('M-52 5Q-25-38 25-28L53-7 21 3-8-5-27 14Z','skin',3)+l('M-34 2-9-21 16-9 26-16M3 9 22 17 41 2',ivory,4)+shine,
  codOil:()=>at(0,-4,1,spoon,-60)+at(-21,-10,.7,fry('sun'),12)+pearl(21,27,9,'sun')+pearl(31,13,5,'sun'),
  splitPearl:()=>pair(at(21,0,1,p('M-10-28C30-28 30 29-10 29L-5 17-11 7-4-1-11-11Z','mist',3)+l('M0-20Q11-13 11 1',glint,3),13))+stars([[0,1,16],[44,23,7]]),
  soupLadle:()=>at(0,-7,1.16,spoon,54)+at(-18,10,.64,shrimp)+l('M-27-5Q-39-13-29-24M-16-10Q-9-18-17-23',foam,2.5),
  kitchenKnife:()=>at(-7,1,1.12,cleaver,45)+shine,
  plankton:()=>at(-28,-15,.82,plankter)+at(13,1,1.36,plankter)+at(-29,21,.58,plankter)+bubbles,
  roeBarrel:()=>at(0,5,1.13,barrel('wood')+at(0,-22,1,roe))+pair(pearl(41,18,8,'red')+pearl(33,28,5,'hair')),
  bigFork:()=>at(2,5,1,rim('M0-12V54',gold,10)+rim('M-19-39V-13Q0 12 19-13V-39M0-3V-39',ivory,6),49)+at(16,-11,.8,fry('red'),-9),
  secondBowl:()=>at(20,-14,.95,bowl+at(2,-5,.7,roe),9)+at(-19,12,1,bowl+at(2,-8,.56,fry()),-8),
  feedingTime:()=>at(0,-5,1,timer)+pair(at(35,12,.62,fry('hair'),-24)),
  banquetTide:()=>at(0,13,1.2,surf)+pair(at(35,-7,.8,bowl+at(0,-2,.78,shrimp),12))+at(0,2,.84,crab)+shine,
  whaleTail:()=>p('M-14 39Q-8 10-33 9Q-63 7-62-35Q-18-37 0-16Q26-38 62-34Q54 8 31 8Q7 6 14 39Z','blue',3.5)+
   pair(l('M6-9Q19-24 47-27M13-5Q30-19 48-19',foam,2.6))+at(0,26,.76,surf)+bubbles
 })
 const school=repeat(3,i=>at(28*i-28,-17+8*i,.54,fry(['ice','sun','mist'][i])))+
  repeat(2,i=>at(21-i*37,20-i*6,.63,fry(i?'wisp':'ice')))
 const net=pair(repeat(4,i=>l('M'+(-48+i*18)+'-25l32 50','#f8ca86',2.2)))+
  rim('M-51-25H51L18 26H-18Z','#e1a158',4)+repeat(6,i=>pearl(i*19-47,-25,4,'red'))
 const eel=(c='wisp')=>p('M-48-5C-21 25-16-24 13-16Q36-17 33 0Q31 12 13 3C-3-7-27 37-48-5Z',c,3)+
  l('M-32 6C-18 17 2-17 12-10',ivory,2.4)+pearl(20,-8,5,'bone')+e(21,-8,2,ink,0)+l('M23 1 32-1',ink,2)
 const rays=repeat(4,i=>l('M'+(i*10-64)+' '+(10*i-15)+'l28-11',foam,3-i*.5))
 const gull=p('M-3-5Q-16-37-64-32Q-50-14-29-12L-34-7-21 3-37 18-21 16-23 27 3 12Q30 19 35 1Q30-19 9-5Q25-31 43-34Q14-47-3-5Z','mist',3)+
  f('M-62-31-31-25-49-22-37-15-51-21Z',ink)+p('M29-4 52 3 30 5Z','sun',2.3)+e(22,-6,3,ink,0)
 const wreath=pair(repeat(4,i=>at(33+10*Math.sin(i),i*14-17,1,p('M-8 9Q-14-12 8-11Q12 4-8 9Z','sun',2),-25+i*21)))
 gallery(['blue',foam,'#183375'],{
  scoutRush:()=>rays+at(-6,4,.91,scout,-13)+at(40,8,.69,prongs,54),
  quickFin:()=>rays+at(9,-3,1.31,sail,13)+l('M-55 27Q2 33 53 13',foam,4),
  silverFry:()=>school+bubbles,
  dartShoal:()=>rays+at(5,2,1.42,fry('metal'),-16)+stars([[45,-10,11]]),
  netMarch:()=>at(0,0,.96,school)+at(-3,1,1.03,net,-10),
  gullCry:()=>at(-4,1,.95,gull,-9)+pair(l('M46 11Q55 17 45 26M54 9Q65 17 52 30',gold,3)),
  surgeRide:()=>at(0,14,1.01,surf)+at(-4,-7,.6,scout,8)+at(-9,18,1,p('M-41 0Q0 21 41-4L34 7Q0 26-38 8Z','wood',3),-13),
  eelTwins:()=>at(-6,-15,1,eel('mint'),-19)+at(9,12,1,eel('hair'),-9)+bubbles,
  bubbleRace:()=>at(-24,8,.95,bubble(0,0,31)+at(0,0,.49,scout),-14)+at(33,-14,.76,bubble(0,0,31)+at(0,2,.75,fry('red')),-9),
  rallyReef:()=>pair(at(42,1,.98,coralArm,18))+at(0,-11,.86,conch,-15)+at(0,20,.75,school),
  finDrum:()=>at(0,8,1,barrel('red')+e(0,-23,23,'bone',3,ink,7))+pair(at(32,-9,.85,sail,51))+jewel(0,12,12,'sun'),
  zigzag:()=>p('M-63 2 38-41 12-10 56-13-33 42-11 5Z','sun',3)+at(12,6,1.04,fry(),-39),
  stormShoal:()=>at(0,9,1.2,surf)+at(5,-6,1.08,school,-20)+at(-23,12,.73,school,-20),
  raceKing:()=>wreath+at(-1,4,.91,scout)+at(0,-27,.49,diadem,-5)+pearl(0,30,10,'sun')+shine
 })
 const spike=p('M0-31 6 1 0 6-6 1Z','acid',2.6)+l('M0-18V-4',ivory,1.4)
 const urchin=wheel(12,0,0,at(0,-9,1,spike))+e(0,0,23,'violet',3)+pair(pearl(9,-2,7,'ruby')+e(8,-2,3,ink,0))+l('M-8 11Q0 6 8 11',ink,2)
 const tentacles=repeat(5,i=>at(i*10-20,0,1,l('M0 0Q-12 7-1 16T-1 36',i%2?sea:ivory,3.8)))
 const jelly=c=>tentacles+p('M-29 1C-29-40 29-40 29 1L19-4 10 3 0-5-10 3-18-4Z',c,2.8)+
  l('M-21-9Q-15-21-4-22',glint,2.8)+pair(e(7,-10,3,ink,0))
 const weed=c=>p('M-7 32Q-19 23-19 2L-11 4Q-20-15-3-34L1-16 13-25Q20-7 11 5L19 3Q13 30-7 32Z',c,2.8)+
  l('M-7 32Q4 5 0-19M-4 18 7 11M-2 2-9-5',foam,1.8)
 const venom=pair(at(43,13,1,p('M0-16Q17 10 0 10Q-17 10 0-16Z','acid',2)+e(-2,3,2,glint,0),16)+pearl(29,25,5,'acid'))
 const clam=p('M-31 3Q-34-14-21-15Q-22-29-10-25Q1-35 11-25Q24-29 23-15Q34-12 31 3L13 22H-13Z','mist',3)+
  pair(l('M5 18 22-10M1 18 10-20M10 19 27 2','#965891',2.4))+p('M-15 19H15L20 26H-20Z','sun',2)
 const beard=pair(repeat(3,i=>at(9+11*i,9,1,p('M-5-1 1 25 6 1Z','bone',2),-10*i)))
 const stingray=pair(p('M0-18Q18-19 47-29L36 8 6 26 0 19Z','blue',3)+l('M7-10 36-19 29 2 14 10',foam,2.7)+
  repeat(3,i=>pearl(i*8+9,i*2-4,2.7,'ice')))+p('M0-24Q-20-8 0 16Q20-8 0-24Z','leaf',2.7)+jewel(0,-9,8,'mint')
 gallery(['leaf','#e0ff5e','#3c2053'],{
  urchinThorn:()=>at(-5,2,1,urchin)+at(23,3,1.36,spike,37),
  seaNettle:()=>pair(at(27,8,.91,weed('leaf'),32))+at(0,-6,1.07,weed('acid'),-11)+venom,
  acidFin:()=>at(-8,-8,1.13,sail,-16)+at(0,13,.83,surf)+venom,
  inkVeil:()=>repeat(7,i=>e(-39+i*13,8+14*Math.sin(i*2),17+i%3*3,'night',1))+at(12,-2,1,jelly('violet'))+bubbles,
  lionFish:()=>pair(at(3,4,1.04,sail))+at(-4,3,1.32,fry('hair'))+l('M-17-10-22 8M-10-11-15 10M-2-12-7 9',ivory,3),
  coralFang:()=>pair(at(28,-6,.99,coralArm,27))+p('M-20-28Q-23 7 21 39Q8 10 19-28Z','bone',3)+
   p('M-25-29Q-10-41 26-30L18-15 5-18-3-10-22-16Z','red',2.6)+venom,
  stoneFish:()=>at(-30,7,1.15,stone)+at(23,13,1.27,stone)+at(3,1,.96,comb)+at(2,7,1.19,fry('leaf'))+venom,
  mantaSkin:()=>rim('M14 4Q-3 43-25 34Q-51 26-61 36',sea,4)+at(7,-4,1.09,stingray,17),
  jellyBloom:()=>pair(at(38,-6,.77,jelly('violet'),24))+at(0,4,1.1,jelly('ruby'))+bubbles,
  reefDance:()=>pair(at(21,-2,.95,tentacles+e(0,-3,23,'red',3,ink,9)+e(0,-6,12,'sun',2,ink,5),203))+bubbles,
  shedSpikes:()=>at(-6,6,.83,urchin)+pair(at(39,14,1.18,spike,42)+at(27,-14,.83,spike,28)),
  razorClam:()=>at(0,-9,1.1,clam)+at(0,14,.91,clam,180)+p('M-43-4 30-9 49-3-35 8Z','metal',2.2)+shine,
  abyssCrown:()=>at(0,-4,1.15,comb)+at(0,-2,1.32,diadem)+venom+stars([[0,-30,10]]),
  cobraEel:()=>at(4,13,1.49,eel('acid'),-17)+at(30,-24,.72,diadem,-9)+at(-38,1,.6,coralArm)+venom
 })
 const chest=p('M-34-4V-17Q-30-32-12-27L32-23 36-2Z','wood',3)+
  p('M-35-5 36-1 32 25-32 31Z','brass',3)+rim('M-22-25V24M21-23V24M-34-5H36',gold,5)+
  p('M-8-7H8V11H-8Z','metal',2.4)+l('M0 0V6',ink,3.8)
 const rod=rim('M-41 37Q-6-52 45-28','#eaaf53',5)+rim('M-42 38-28 9','#c5623e',10)+
  l('M-10-12-14-19M10-25 7-32M31-28 29-34',ink,3)+l('M45-29Q62-18 29 8',foam,2.4)+at(32,18,.62,hook)
 const chain=repeat(3,i=>at(i*21-22,0,1,e(0,0,15,'none',8,ink,8)+e(0,0,15,'none',4,'#a2d4f5',8),i%2?25:-19))
 const crescent=p('M17-26A30 30 0 1 0 27 23Q-18 7 17-26Z','sun',3)+stars([[17,-4,9],[27,-16,5]])
 const trap=p('M-33-14 23-25 37 2 30 22-33 11Z','wood',3)+
  repeat(4,i=>at(i*13-18,0,1,l('M0-15Q10 1 0 11',gold,2.8)))+l('M-34-7 25-15M-33 5 34 8',ivory,2)+
  e(27,0,15,'brass',3,ink,24)+e(28,0,10,'night',2,ink,15)
 gallery(['cloth','#ffe69a','#15235a'],{
  reedRod:()=>at(-4,1,1.08,rod)+at(6,23,.56,fry('sun'),-12),
  fishTrap:()=>at(-1,0,1.28,trap,-12)+bubbles,
  floatHook:()=>at(0,15,.89,surf)+at(-8,-3,1.13,floats,32)+bubble(31,-19,8),
  flounder:()=>at(0,0,1.48,fry('brass'))+pearl(9,-13,7,'sun')+e(10,-12,4,ink,0)+
   p('M-64 7Q-16 21 3 6Q22-5 62 12L49 26-55 27Z','bone',2.4)+pair(pearl(23,16,5,'mist')),
  sunkenChest:()=>at(-4,1,1.09,chest,14)+at(-30,20,.75,roe)+bubbles,
  castNet:()=>at(-11,7,1.01,net,23)+at(25,2,.75,fry('hair'),-11)+rays,
  scaleCopy:()=>pair(at(19,-4,.56,stingray,32))+at(0,7,.82,p('M-23-20H23Q28 9 0 31Q-28 9-23-20Z','wisp',3)+l('M-13-5 0 11 13-5',glint,3))+shine,
  fishingSpear:()=>at(8,3,1,rim('M0-9V59','#bd6e47',8)+p('M-5-4-12-18-6-15-9-33-5-29 0-58 5-29 11-35 6-14 13-20 5-4Z','metal',3)+l('M-5-2H5M-5 4H5',gold,4),55)+rays,
  hookChain:()=>at(-9,0,1.04,chain,-23)+at(-35,10,1,hook,-23)+at(35,-7,1,hook,18)+stars([[52,14,9]]),
  doubleCatch:()=>at(-7,-12,1.05,fry('hair'),-12)+at(9,12,1.1,fry('wisp'),-12)+bubbles,
  pearlDiver:()=>at(-18,-5,.81,scout+at(0,-2,.94,mask),25)+pearl(23,13,16)+bubbles,
  marketBell:()=>pair(at(36,7,.64,fry('sun'),-55))+at(0,-3,1.27,gong,14)+shine,
  greatTrawl:()=>at(-2,-8,1.13,net,8)+at(-17,11,.81,chest,-12)+at(21,8,.79,crab,9)+bubbles,
  oldAngler:()=>at(-15,-12,.74,face+at(0,20,1.3,beard)+at(0,-27,.82,clam,180))+at(17,4,.86,rod)+pearl(46,27,6,'sun')
 })
 const turtle=pair(at(26,0,1,f('M-6 0Q20-27 21 2L8 9Q22 10 18 21Q-9 10-6 0Z','mint')))+
  e(0,-19,14,'mint',2.6,ink,17)+pair(pearl(6,-26,4,'night'))+
  p('M-28-4-16-16H16L28-4 23 14 0 29-23 14Z','leaf',3.3)+p('M-15-2 0-11 15-2 11 12 0 18-11 12Z','mint',2.6)+
  pair(l('M14-2 27-4M11 12 21 14',ink,2.4))+l('M0 18V28',ink,2.5)
 const knot=p('M-29 16C-69-19-6-38 12-9L31 28 20 34Q8 14 0-5C-10-32-52 1-15 9Z','leaf',3)
 const pendant=p('M-33-34Q-28-15-21-19L0-6 21-19Q28-15 33-34L29-12 0 2-29-12Z','sun',2.5)+
  p('M0-14 26 6 16 26 0 38-16 26-26 6Z','brass',3)+at(0,10,.61,clam)+pearl(0,9,10,'ice')
 const notes=pair(rim('M36 0V-26L49-17',gold,4)+e(31,2,9,'sun',2.2,ink,7))
 gallery(['night','#54ffda','#113950'],{
  driftTotem:()=>pair(at(32,-12,.9,coralArm,33))+at(0,1,1.45,idol('wood'))+pair(l('M4 20Q16 28 36 16',ivory,3)),
  reefWall:()=>repeat(5,i=>at(-45+i*22,Math.abs(i-2)*9-10,1.16+i*.06,coralArm,-31+i*15))+pair(at(26,24,1,stone)),
  crabClaw:()=>at(0,-2,1.46,claw,-28)+shine,
  kelpKnot:()=>at(-31,11,.93,weed('leaf'),-43)+pair(knot)+jewel(0,1,13,'sun'),
  brineWard:()=>at(0,-1,1.06,pendant)+bubbles,
  backwash:()=>at(0,-9,.82,surf)+at(0,13,.83,surf,180)+stars([[-34,11,8],[42,-4,8]]),
  shellTower:()=>at(-6,18,1,clam)+at(5,2,.78,conch,-19)+at(-4,-21,.58,clam,-4)+bubbles,
  seaCave:()=>p('M-65 34-56-9-26-34 10-40 50-16 65 34H33Q28-17 1-10Q-27-12-33 34Z','metal',3)+
   l('M-36 11-55-8M-10-11-20-32M27-29 14-9M34 12 51 3',ink,2.7)+bubble(0,14,16)+at(-28,22,.55,weed('acid')),
  breakwater:()=>at(0,-2,.97,surf)+repeat(4,i=>at(-44+i*29,23-6*i,.93,stone,14-i*13))+at(-20,-8,.77,stone)+bubbles,
  foamIdol:()=>at(0,10,.96,surf)+at(0,-7,1.21,idol('ice'))+bubbles+pair(pearl(12,-12,6,'night')),
  turtleBell:()=>at(-3,4,1.23,turtle,-14)+at(23,3,.78,gong,21)+stars([[-38,-19,8],[43,-23,10]]),
  tidalPond:()=>at(2,-13,.83,crescent)+at(0,20,.99,surf)+stars([[43,-18,8],[-36,-19,4],[-28,-7,5]]),
  deepPillar:()=>pair(at(32,-6,.84,coralArm,18)+at(32,20,.9,stone))+at(0,13,1.1,idol('blue'))+at(0,-20,.9,idol('sun'))+bubbles,
  tsunami:()=>at(0,13,1.09,surf)+at(-6,-9,.64,face+at(0,-38,.71,diadem))+notes+stars([[-52,-32,7],[0,24,6]])
 })
 return {portrait,relics,colors,symbols}
}
