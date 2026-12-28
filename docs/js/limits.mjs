// Порядок общего забега закреплён в server.py и private.spire_daily_hero.
export const heroIds=Object.freeze(['keeper','chrono','alchemist','mech','pack','pirate','dragon','murloc'])
export const rank='0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV'.split(' ')
export const lastFloor=s=>s.mode==='endless'?'∞':(s.act===4?46:45)+(s.ascension===15?1:0)
export const trials=[
 'Обычные условия Таверны.',
 'На этажах 10 и 13 чаще встречается элита. У обычных врагов +2% к урону. У всех врагов во II акте +1,1% к ХП.',
 'Бонус к урону обычных врагов растёт до 2,5%. В I акте первый одиночный удар цикла делится на два.',
 'Элита наносит на 1% больше урона и начинает с Ритуалом 1.',
 'Меньше случайных Привалов. Боссы получают новые приёмы и ещё 1 Силу во второй фазе.',
 'После акта возвращается 90% недостающего здоровья.',
 'В начале похода у героя 98% здоровья.',
 'С 5-го этажа возможны засады. Обычные враги прочнее и через ход получают Блок или ослабляют вас. Со II акта получают Заслон. С VII до X он растёт от 1 до 4, а в тройках — до 1–2. Яд врагов убывает на 2.',
 'У элиты и боссов +1 Сила и больше ХП. Со II акта начинают с Заслоном. В III акте прибавка ХП врагов растёт до 17% на X. Во II и III актах растёт предел урона за серию.',
 'Покупки и удаление карт в Лавке дороже на 15%. Яд врагов убывает на 3.',
 'В колоде неснимаемое проклятие «Тяжесть Короны».',
 'На поясе два места под зелья. На 8-м этаже больше элиты, а с 8-го этажа засады встречаются чаще.',
 'Вдвое меньше шансов на ★ в наградах и на события с золочением.',
 'За боссов дают на 25% меньше монет.',
 'Максимум здоровья в начале похода снижен на 13%.',
 'Вершина Шпиля. В третьем акте два разных босса подряд без привала. У второго на 20% больше здоровья и снижен предел урона за серию.',
]
export function migrateLadder(profile,history=[]){
 profile.heroPeak??={}
 for(const row of history){
  if(row?.mode==='normal'&&row.ascension===15&&(row.win??row.won)===true&&heroIds.includes(row.hero))profile.heroPeak[row.hero]=true
 }
 const legacy=!profile.heroAscension
 profile.unlocks??=[]
 profile.heroAscension??={}
 profile.selectedAscension??={}
 const clamp=(n,max)=>Number.isInteger(n)?Math.min(max,Math.max(0,n)):0
 for(const hero of heroIds){
  const old=legacy&&!['pack','pirate','dragon','murloc'].includes(hero)&&profile.unlocks?.includes(hero)?Math.max(1,clamp(profile.ascension,5)):0
  profile.heroPeak[hero]=profile.heroPeak[hero]===true
  profile.heroAscension[hero]=profile.heroPeak[hero]?15:clamp(profile.heroAscension[hero]??old,15)
  profile.selectedAscension[hero]=clamp(profile.selectedAscension[hero]??profile.heroAscension[hero],profile.heroAscension[hero])
 }
 profile.ascension=Math.max(...heroIds.map(hero=>profile.heroAscension[hero]))
 return profile
}

