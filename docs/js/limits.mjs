// Порядок общего забега закреплён в server.py и private.spire_daily_hero.
export const heroIds=Object.freeze(['keeper','chrono','alchemist','mech','pack'])
export const rank='0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV'.split(' ')
export const lastFloor=s=>(s.act===4?46:45)+(s.ascension===15?1:0)
export const trials=[
 'Обычные условия Таверны.',
 'На этажах 8, 10 и 13 чаще встречается элита.',
 'Обычные враги бьют на 8% сильнее. Часть атак становится двойной.',
 'Элита наносит на 10% больше урона и начинает с Ритуалом 1.',
 'Боссы получают новые приёмы и ещё 2 Силы во второй фазе.',
 'После прохождения акта возвращается 75% недостающего здоровья.',
 'В начале похода у героя 90% здоровья.',
 'У обычных врагов на 10% больше здоровья. Каждое второе действие даёт блок или накладывает Слабость.',
 'У элиты и боссов на 10% больше здоровья и 1 Сила на старте.',
 'Покупки и удаление карт в Лавке дороже на 15%.',
 'В колоде неснимаемое проклятие «Тяжесть Короны».',
 'На поясе только два места под зелья.',
 'Вдвое меньше шансов на ★ в наградах и на события с золочением.',
 'За боссов дают на 25% меньше монет.',
 'Максимум здоровья в начале похода снижен на 10%.',
 'Вершина Шпиля. В конце третьего акта победите двух разных боссов подряд без лечения и привала между боями.'
]
export function migrateLadder(profile){
 const legacy=!profile.heroAscension
 profile.heroAscension??={}
 profile.selectedAscension??={}
 const clamp=(n,max)=>Number.isInteger(n)?Math.min(max,Math.max(0,n)):0
 for(const hero of heroIds){
  const old=legacy&&hero!=='pack'&&profile.unlocks?.includes(hero)?Math.max(1,clamp(profile.ascension,5)):0
  profile.heroAscension[hero]=clamp(profile.heroAscension[hero]??old,15)
  profile.selectedAscension[hero]=clamp(profile.selectedAscension[hero]??profile.heroAscension[hero],profile.heroAscension[hero])
 }
 profile.ascension=Math.max(...heroIds.map(hero=>profile.heroAscension[hero]))
 return profile
}

