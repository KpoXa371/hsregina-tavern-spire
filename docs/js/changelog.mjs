export const PATCH_NOTES=[
 {
  version:'5.4.0',
  title:'Что нового · v5.4',
  greeting:'С возвращением! У меня для тебя новая карта Шпиля. Куда пойдём за Короной?',
  items:[
   {icon:'map',title:'4 новых биома в актах I–III',
    text:'Затопленный Причал, Оранжерея Шипов, Пепельное Горнило и Забытый Архив. В каждом свои враги, боссы и события. В Забеге дня маршрут у всех общий.'},
   {icon:'floor',title:'Опаснее с каждым Возвышением',
    text:'На карте меньше привалов и больше засад. На XV в конце III акта ждут два босса подряд.'},
   {icon:'sword',title:'За боем легче следить',
    text:'Эффекты и подписи показывают, как работают Дублоны, бочки, Бортовой залп и Магнетизм.'},
   {icon:'energy',title:'Меньше нагрузки на телефон',
    text:'Чтобы телефон меньше нагревался в Telegram, мы упростили графику и обработку звука. В паузах анимации замирают.'},
   {icon:'deck',title:'Баланс и другие изменения',
    text:'Выровняли все 35 веток и перерисовали Порохового подрывника. В Прессе и других сделках заранее видна награда. Уточнили описание Магнетара и убрали лишнюю подпись в рейтинге.'}
  ]
 }
]
export const CURRENT_PATCH=PATCH_NOTES[0].version

export function shouldShowPatchNote(account,{isNewPlayer,hasStory}){
 return !isNewPlayer&&!hasStory&&account.profile.seenPatch!==CURRENT_PATCH
}

export function markPatchSeen(profile,version=CURRENT_PATCH){
 return {...profile,seenPatch:version}
}
