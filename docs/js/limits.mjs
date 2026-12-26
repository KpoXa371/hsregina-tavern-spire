// Порядок общего забега закреплён в server.py и private.spire_daily_hero.
export const heroIds=Object.freeze(['keeper','chrono','alchemist','mech','pack'])
export const rank='0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV'.split(' ')
export const lastFloor=s=>(s.act===4?46:45)+(s.ascension===15?1:0)
export const trials=[
 'Обычные условия Таверны.',
 'На этажах 8, 10 и 13 чаще встречается элита.',
 'Урон обычных врагов растёт на 1,5%. Некоторые удары становятся двойными.',
 'Элита наносит на 1% больше урона и начинает с Ритуалом 1.',
 'Боссы получают новые приёмы и ещё 1 Силу во второй фазе.',
 'После акта возвращается 90% недостающего здоровья.',
 'В начале похода у героя 95% здоровья.',
 'Обычные враги получают на 1% больше ХП в первом акте и на 15,5% в остальных. Каждое второе действие даёт блок или накладывает Слабость. Со II акта начинают с двумя Заслонами.',
 'У элиты и боссов +1 Сила и больше ХП (на 1% в первом акте, на 15,5% в остальных). Со II акта начинают с Заслоном. В цехе и цитадели растёт предел урона за серию.',
 'Покупки и удаление карт в Лавке дороже на 15%.',
 'В колоде неснимаемое проклятие «Тяжесть Короны».',
 'На поясе только два места под зелья.',
 'Вдвое меньше шансов на ★ в наградах и на события с золочением.',
 'За боссов дают на 25% меньше монет.',
 'Максимум здоровья в начале похода снижен на 6%.',
 'Вершина Шпиля. В третьем акте два разных босса подряд без привала. У второго снижен предел урона за серию.',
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

