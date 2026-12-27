// Порядок общего забега закреплён в server.py и private.spire_daily_hero.
export const heroIds=Object.freeze(['keeper','chrono','alchemist','mech','pack','pirate','dragon'])
export const rank='0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV'.split(' ')
export const lastFloor=s=>(s.act===4?46:45)+(s.ascension===15?1:0)
export const trials=[
 'Обычные условия Таверны.',
 'На этажах 8, 10 и 13 чаще встречается элита.',
 'Урон обычных врагов растёт на 1,5%. В погребах и цитадели первый одиночный удар цикла делится на два.',
 'Элита наносит на 1% больше урона и начинает с Ритуалом 1.',
 'Боссы получают новые приёмы и ещё 1 Силу во второй фазе.',
 'После акта возвращается 90% недостающего здоровья.',
 'В начале похода у героя 98% здоровья.',
 'Обычные враги крепче на 1%, 3% и 17% по актам, через ход получают Блок или ослабляют вас. Со II акта у них 4 Заслона. В цитадели снова бьют одним ударом. Яд на всех врагах убывает на 3.',
 'У элиты и боссов +1 Сила и больше ХП (на 1%, 3%, затем 17%). Со II акта начинают с двумя Заслонами. В цехе и цитадели растёт предел урона за серию.',
 'Покупки и удаление карт в Лавке дороже на 15%.',
 'В колоде неснимаемое проклятие «Тяжесть Короны».',
 'На поясе только два места под зелья.',
 'Вдвое меньше шансов на ★ в наградах и на события с золочением.',
 'За боссов дают на 25% меньше монет.',
 'Максимум здоровья в начале похода снижен на 13%.',
 'Вершина Шпиля. В третьем акте два разных босса подряд без привала. У второго на 5% больше здоровья и снижен предел урона за серию.',
]
export function migrateLadder(profile){
 const legacy=!profile.heroAscension
 profile.heroAscension??={}
 profile.selectedAscension??={}
 const clamp=(n,max)=>Number.isInteger(n)?Math.min(max,Math.max(0,n)):0
 for(const hero of heroIds){
  const old=legacy&&!['pack','pirate','dragon'].includes(hero)&&profile.unlocks?.includes(hero)?Math.max(1,clamp(profile.ascension,5)):0
  profile.heroAscension[hero]=clamp(profile.heroAscension[hero]??old,15)
  profile.selectedAscension[hero]=clamp(profile.selectedAscension[hero]??profile.heroAscension[hero],profile.heroAscension[hero])
 }
 profile.ascension=Math.max(...heroIds.map(hero=>profile.heroAscension[hero]))
 return profile
}

