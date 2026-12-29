import {biomeFoes} from './biome-foes.mjs'
// Шпиль Таверны · авторская партитура HSRegina. Время в шестнадцатых долях.
// Ступени в мелодиях относительны к корню текущего аккорда. Ноль — первая ступень.
const modes = {
  major: [0,2,4,5,7,9,11], minor: [0,2,3,5,7,8,10],
  dorian: [0,2,3,5,7,9,10], mix: [0,2,4,5,7,9,10],
  phrygian: [0,1,3,5,7,8,10], lydian: [0,2,4,6,7,9,11],
  rift: [0,2,3,5,6,9,10]
}
const themes = {
  // На прилавке звенят монеты. Скрипки подхватывают затакт клавесина.
  shop:{
    root:65,mode:'major',bpm:106,beats:16,lead:'pizz',reply:'keys',
    chords:[0,3,-2,4,2,5,1,4],bass:[0,3,6,8,11,14],arp:[2,5,7,10,13,15],
    call:[[1,2],[3,4],[4,7],[7,6],[9,4],[11,2],[14,1]],answer:[[0,4],[2,2],[5,1],[6,2],[10,4],[13,0]]
  },
  rest:{
    root:60,mode:'major',bpm:68,beats:12,lead:'cello',reply:'harp',
    chords:[0,-2,3,0,2,1,-3,0],bass:[0,6],arp:[0,2,4,6,9],
    call:[[0,2],[4,1],[6,0],[10,2]],answer:[[0,4],[5,5],[6,4],[9,2]]
  },
  event:{
    root:62,mode:'dorian',bpm:75,beats:16,lead:'pizz',reply:'harp',
    chords:[0,0,-2,1,3,1,-1,4],bass:[0,10],arp:[1,3,8,11],
    call:[[0,4],[2,5],[3,2],[10,6]],answer:[[2,7],[5,4],[9,3],[11,1]]
  },
  resultWin:{
    root:62,mode:'major',bpm:94,beats:16,lead:'brass',reply:'horn',
    chords:[0,4,5,3,0,1,4,0],bass:[0,8,12],arp:[0,2,4,7,8,10,12,14],
    call:[[0,0],[3,2],[4,4],[7,4],[8,7],[14,6]],answer:[[0,7],[4,4],[6,5],[8,4],[12,2]]
  },
  resultLoss:{
    root:57,mode:'minor',bpm:64,beats:12,lead:'cello',reply:'harp',
    chords:[0,-2,2,-3,3,1,4,0],bass:[0],arp:[0,3,5,8,10],
    call:[[0,7],[4,6],[6,4],[9,3]],answer:[[0,2],[3,1],[6,0]]
  },
  // Стеклянные капли Алхимика и канон Хрономанта.
  distillery:{
    root:65,mode:'lydian',bpm:80,beats:12,lead:'flute',reply:'pizz',
    chords:[0,1,2,-2,3,0,4,0],bass:[0,7],arp:[1,3,5,8,10],
    call:[[0,4],[2,3],[4,2],[7,4],[10,7]],answer:[[1,7],[4,3],[6,2],[9,0]]
  },
  pendulum:{
    root:60,mode:'dorian',bpm:86,beats:16,lead:'keys',reply:'bell',
    chords:[0,3,-1,2,1,4,-3,0],bass:[0,8],arp:[0,4,6,8,12,14],
    call:[[0,2],[2,4],[6,3],[8,7],[12,6]],answer:[[2,4],[4,2],[8,1],[10,4],[14,0]]
  },
  // Прилив. На карте выдерживаем 6/8, в бою шестая доля предвосхищает удар волны.
  harbor:{
    root:62,mode:'dorian',bpm:77,beats:12,lead:'flute',reply:'lute',
    chords:[0,0,-2,-3,2,4,3,-2],bass:[0,6],arp:[0,3,5,7,9],
    call:[[0,2],[4,4],[5,7],[8,6],[9,4]],answer:[[1,0],[3,2],[6,1],[9,0]]
  },
  undertow:{
    root:59,mode:'dorian',bpm:103,beats:12,lead:'lute',reply:'flute',
    chords:[0,2,3,-2,3,4,-1,-2],bass:[0,3,6,9],arp:[0,2,4,5,8,10],
    call:[[0,2],[1,4],[3,7],[5,6],[6,4],[10,0]],answer:[[0,0],[2,4],[3,2],[5,4],[9,1],[10,0]]
  },
  tideQueen:{
    root:63,mode:'minor',bpm:126,beats:12,lead:'harp',reply:'flute',
    chords:[0,3,4,0,-1,2,-2,1],bass:[0,3,6,10],arp:[0,1,3,4,6,9,10],
    call:[[0,7],[3,6],[4,4],[6,2],[9,3],[10,4]],answer:[[1,7],[2,4],[3,6],[5,5],[6,4],[8,2],[11,1]]
  },
  leviathan:{
    root:57,mode:'phrygian',bpm:119,beats:12,lead:'keys',reply:'lute',
    chords:[0,-2,1,0,3,-3,-1,-2],bass:[0,3,6,8,10],arp:[0,1,3,5,6,8,10],
    call:[[0,0],[2,0],[4,1],[6,4],[8,5],[10,1]],answer:[[1,0],[2,1],[3,3],[6,7],[8,4],[11,2]]
  },
  // Стеклянный купол. Рассыпчатые колокольчики и паузы между вдохами флейты.
  greenhouse:{
    root:61,mode:'lydian',bpm:69,beats:16,lead:'bell',reply:'flute',
    chords:[0,2,0,3,-2,2,4,-3],bass:[0,9],arp:[1,3,6,9,12,14],
    call:[[0,2],[6,4],[9,7],[12,3]],answer:[[0,5],[4,4],[8,2],[10,3],[13,0]]
  },
  pollen:{
    root:62,mode:'lydian',bpm:96,beats:14,lead:'flute',reply:'keys',
    chords:[0,-3,1,3,0,2,3,-3],bass:[0,5,8,11],arp:[0,2,3,5,7,9,10,12],
    call:[[0,0],[2,3],[5,2],[7,4],[10,6],[11,5]],answer:[[0,7],[1,5],[3,3],[7,1],[9,4],[12,3]]
  },
  briarDuchess:{
    root:60,mode:'minor',bpm:121,beats:14,lead:'bell',reply:'keys',
    chords:[0,2,4,2,1,-1,-3,1],bass:[0,4,8,12],arp:[0,2,4,7,8,9,11,13],
    call:[[0,7],[2,3],[4,4],[6,5],[7,2],[9,3]],answer:[[0,7],[3,5],[4,1],[6,4],[8,3],[10,1]]
  },
  orchidHunter:{
    root:63,mode:'dorian',bpm:134,beats:14,lead:'flute',reply:'lute',
    chords:[0,4,1,-3,2,-1,-2,0],bass:[0,2,6,8,11],arp:[1,2,4,6,8,10,11,12],
    call:[[0,4],[1,0],[4,4],[5,2],[8,7],[11,6]],answer:[[1,5],[2,4],[4,2],[7,4],[9,1],[11,0],[13,4]]
  },
  // Горнило. Несимметричный стук молотов и густой бас.
  hearth:{
    root:58,mode:'phrygian',bpm:88,beats:14,lead:'lute',reply:'keys',
    chords:[0,1,-3,4,2,0,-1,1],bass:[0,6,11],arp:[0,3,6,8,11,12],
    call:[[0,0],[5,1],[6,4],[9,2],[12,1]],answer:[[1,2],[3,1],[5,2],[8,5],[11,4]]
  },
  bellows:{
    root:59,mode:'phrygian',bpm:112,beats:16,lead:'keys',reply:'lute',
    chords:[0,-1,1,4,0,-3,1,-2],bass:[0,4,7,9,13],arp:[1,3,5,7,8,11,13,15],
    call:[[0,0],[2,1],[3,2],[7,0],[8,1],[11,4],[14,6]],answer:[[0,2],[3,1],[4,0],[7,4],[10,3],[12,1],[15,0]]
  },
  goldSmith:{
    root:59,mode:'mix',bpm:128,beats:14,lead:'keys',reply:'bell',
    chords:[0,3,-3,-2,1,0,3,4],bass:[0,3,6,9,12],arp:[0,3,5,7,8,10,12],
    call:[[0,0],[3,4],[6,2],[8,7],[9,4],[12,0]],answer:[[0,2],[1,3],[4,4],[6,2],[8,4],[10,3],[12,2]]
  },
  emberPhoenix:{
    root:62,mode:'lydian',bpm:133,beats:16,lead:'harp',reply:'bell',
    chords:[0,1,2,3,4,3,-3,0],bass:[0,6,9,12],arp:[0,2,5,7,9,10,12,14],
    call:[[0,0],[2,2],[4,3],[5,4],[8,7],[12,6],[14,5]],answer:[[0,7],[3,4],[5,5],[6,7],[8,6],[11,4],[14,2]]
  },
  // Архив. Перекличка коротких двухнотных фраз между полками.
  library:{
    root:64,mode:'minor',bpm:73,beats:16,lead:'harp',reply:'keys',
    chords:[0,-2,2,4,0,1,2,0],bass:[0,7],arp:[1,2,6,7,10,14],
    call:[[0,4],[1,3],[6,6],[8,4],[13,0]],answer:[[1,4],[3,7],[7,4],[8,2],[12,0]]
  },
  paperStorm:{
    root:62,mode:'minor',bpm:101,beats:16,lead:'bell',reply:'harp',
    chords:[0,4,-2,1,-3,0,2,3],bass:[0,2,7,10,13],arp:[0,1,4,6,9,11,12,15],
    call:[[0,4],[1,3],[4,2],[7,7],[9,4],[12,3],[13,2]],answer:[[0,2],[3,4],[5,3],[7,6],[9,4],[11,6],[13,5]]
  },
  inkJudge:{
    root:58,mode:'phrygian',bpm:124,beats:16,lead:'keys',reply:'harp',
    chords:[0,-2,1,-2,2,4,0,-1],bass:[0,4,6,10,12],arp:[0,4,5,7,10,12,13,15],
    call:[[0,4],[4,3],[5,1],[8,7],[10,6],[12,5]],answer:[[0,1],[2,4],[5,0],[7,2],[10,4],[12,0],[13,1]]
  },
  lastReader:{
    root:61,mode:'dorian',bpm:120,beats:14,lead:'flute',reply:'bell',
    chords:[0,-2,4,2,3,-3,1,-2],bass:[0,5,7,12],arp:[0,2,4,7,8,9,11,13],
    call:[[0,7],[1,5],[5,3],[8,4],[10,5],[12,3]],answer:[[0,5],[3,6],[4,2],[7,7],[9,5],[10,2],[12,0]]
  },

  // Шаги у входа в погреб. Пара тяжёлых акцентов, затем лёгкий перебор.
  cooper:{
    root:60,mode:'mix',bpm:122,beats:12,lead:'lute',reply:'keys',
    chords:[0,-2,-1,2,-3,1,3,0],bass:[0,3,6,8],arp:[0,2,3,6,7,10],
    call:[[0,0],[1,2],[3,4],[5,4],[6,3],[9,0]],
    answer:[[0,4],[2,2],[3,0],[6,7],[7,4],[10,2]]
  },
  ledger:{
    root:63,mode:'minor',bpm:120,beats:12,lead:'keys',reply:'bell',
    chords:[0,4,0,-1,2,-2,3,4],bass:[0,3,5,8,9],arp:[0,2,3,5,6,8,10],
    call:[[0,4],[1,1],[2,2],[4,4],[5,6],[7,5],[9,3]],
    answer:[[1,0],[2,4],[3,2],[5,4],[6,3],[8,0],[10,1]]
  },
  // Две нити в неравных долях. Челнок обходит тяжёлую долю баса.
  loom:{
    root:59,mode:'lydian',bpm:124,beats:14,lead:'harp',reply:'keys',
    chords:[0,1,-2,4,1,0,2,-2],bass:[0,4,8,11],arp:[0,3,4,7,8,10,12],
    call:[[1,0],[2,4],[5,7],[6,3],[8,5],[10,6],[12,2]],
    answer:[[0,7],[3,4],[4,3],[6,5],[9,2],[11,4],[12,0]]
  },
  crucible:{
    root:58,mode:'phrygian',bpm:134,beats:16,lead:'keys',reply:'lute',
    chords:[0,0,4,1,3,-2,-1,1],bass:[0,3,6,8,13],arp:[1,3,6,7,9,12,15],
    call:[[0,0],[3,2],[6,5],[8,4],[10,1],[13,0]],
    answer:[[0,0],[2,1],[5,4],[6,3],[9,0],[10,2],[13,4]]
  },
  falconer:{
    root:62,mode:'dorian',bpm:132,beats:12,lead:'flute',reply:'harp',
    chords:[0,-3,2,-1,0,3,1,4],bass:[0,5,6,10],arp:[0,2,4,6,9,10],
    call:[[0,7],[1,6],[3,7],[5,4],[6,5],[8,2],[10,0]],
    answer:[[0,0],[1,4],[3,6],[4,5],[6,3],[9,4]]
  },
  glassQueen:{
    root:61,mode:'minor',bpm:118,beats:16,lead:'bell',reply:'harp',
    chords:[0,2,4,3,0,-2,-1,-3],bass:[0,4,10,14],arp:[0,2,4,5,8,10,12,13],
    call:[[0,2],[2,7],[4,4],[6,2],[8,5],[11,4],[13,1]],
    answer:[[0,4],[3,7],[4,3],[7,4],[8,0],[10,2],[14,0]]
  },
  // Один взмах крыла занимает три доли, второй начинается на затакте валторны.
  roost:{
    root:61,mode:'dorian',bpm:83,beats:12,lead:'horn',reply:'harp',
    chords:[0,2,-3,0,3,1,-1,0],bass:[0,6,10],arp:[0,3,5,6,8,11],
    call:[[0,0],[3,2],[5,4],[6,7],[9,5],[11,4]],
    answer:[[0,7],[1,5],[4,2],[6,3],[8,4],[10,0]]
  },
  // Перекличка артели в размере 6/8. Колокольчик отмечает второй взмах весла.
  reef:{
    root:64,mode:'mix',bpm:108,beats:12,lead:'pizz',reply:'flute',
    chords:[0,-1,3,0,-2,1,-1,0],bass:[0,6],arp:[0,2,5,6,8,10],
    call:[[0,2],[2,0],[4,2],[5,4],[6,7],[9,6],[10,4]],
    answer:[[0,5],[2,4],[4,1],[6,2],[8,0],[11,1]]
  },
  // Качка в размере 6/8. На затакт лютни отвечает флейта.
  tide:{
    root:62,mode:'mix',bpm:92,beats:12,lead:'lute',reply:'flute',
    chords:[0,3,-2,0,4,3,-1,0],bass:[0,6,9],arp:[0,2,4,6,7,10],
    call:[[0,2],[2,4],[3,5],[5,4],[6,0],[9,2],[10,1]],
    answer:[[0,4],[1,3],[3,1],[6,2],[7,4],[9,0]]
  },
  dealer:{
    root:63,mode:'dorian',bpm:127,beats:12,lead:'keys',reply:'lute',
    chords:[0,-1,2,-3,0,3,1,-1],bass:[0,5,8],arp:[0,3,5,6,9,11],
    call:[[0,4],[1,5],[3,2],[5,3],[6,4],[9,1]],
    answer:[[1,0],[3,2],[4,4],[7,3],[9,2],[10,4]]
  },
  smelter:{
    root:60,mode:'phrygian',bpm:130,beats:16,lead:'lute',reply:'keys',
    chords:[0,1,0,-2,-3,3,1,0],bass:[0,3,8,11,14],arp:[0,2,6,8,10,12,15],
    call:[[0,0],[3,1],[4,0],[7,4],[8,3],[11,2],[14,1]],
    answer:[[0,7],[2,4],[5,5],[7,3],[10,2],[14,4]]
  },
  bellringer:{
    root:64,mode:'minor',bpm:121,beats:16,lead:'bell',reply:'flute',
    chords:[0,2,-1,-3,1,-2,3,0],bass:[0,6,12],arp:[0,1,4,7,8,11,14],
    call:[[0,7],[4,4],[6,3],[8,6],[12,2],[14,0]],
    answer:[[0,0],[2,3],[4,2],[7,5],[9,4],[12,1]]
  },
  // Две фразы по восемь тактов с ответом второго солиста и вариациями в репризе.
  // «Два свистка». Вечерняя перекличка егеря и стаи в размере 6/8.
  trail: {
    root:62,mode:'dorian',bpm:76,beats:12,lead:'horn',reply:'pipe',
    chords:[0,-2,3,0,2,-1,-3,0],bass:[0,6],arp:[0,3,5,8,10],
    call:[[0,0],[3,4],[5,3],[6,2],[9,0]],
    answer:[[0,4],[2,4],[5,5],[6,7],[9,4],[11,2]]
  },
  workshop: {
    root:60,mode:'mix',bpm:92,beats:16,lead:'harp',reply:'keys',
    chords:[0,-3,1,0,-2,-1,-3,0],bass:[0,6,12],arp:[0,3,6,8,12,14],
    call:[[0,2],[3,4],[4,2],[8,5],[11,4],[14,2]],answer:[[1,0],[4,2],[6,3],[8,2],[12,0]]
  },
  queenBee: {
    root:61,mode:'dorian',bpm:129,beats:14,lead:'flute',reply:'harp',
    chords:[0,3,-2,1,-1,2,-3,0],bass:[0,5,8,12],arp:[0,2,4,5,8,9,10,12],
    call:[[0,4],[2,5],[3,4],[5,7],[7,4],[8,2],[10,3]],answer:[[0,5],[1,4],[4,2],[6,0],[8,2],[10,1]]
  },
  corsair: {
    root:58,mode:'mix',bpm:128,beats:12,lead:'lute',reply:'flute',
    chords:[0,-3,0,2,3,-1,-3,0],bass:[0,4,6,10],arp:[0,3,5,7,9,11],
    call:[[0,0],[3,4],[4,7],[6,6],[9,4],[10,3]],answer:[[0,2],[2,1],[4,0],[6,4],[8,0],[10,2]]
  },
  conductor: {
    root:59,mode:'phrygian',bpm:131,beats:16,lead:'keys',reply:'bell',
    chords:[0,1,3,0,-3,1,-1,0],bass:[0,3,7,10,14],arp:[0,3,5,7,9,11,14],
    call:[[0,2],[3,3],[6,2],[7,0],[10,4],[13,5],[14,4]],answer:[[0,7],[3,4],[5,2],[8,1],[11,0],[14,2]]
  },
  midnight: {
    root:60,mode:'minor',bpm:126,beats:14,lead:'bell',reply:'keys',
    chords:[0,-2,3,-3,-1,0,2,-3],bass:[0,6,10],arp:[0,2,4,6,10,12],
    call:[[0,7],[4,4],[6,5],[9,3],[10,2],[12,1]],answer:[[0,0],[3,4],[6,2],[8,1],[10,0],[13,4]]
  },
  oracle: {
    root:63,mode:'lydian',bpm:122,beats:16,lead:'harp',reply:'flute',
    chords:[0,1,-2,2,-3,0,-1,1],bass:[0,4,10,12],arp:[0,2,5,7,10,12,14],
    call:[[0,0],[2,3],[5,4],[6,7],[10,4],[12,2],[14,3]],answer:[[0,7],[4,5],[6,4],[8,2],[11,3],[14,0]]
  },
  winterStag: {
    root:57,mode:'dorian',bpm:128,beats:16,lead:'flute',reply:'lute',
    chords:[0,3,0,-1,-2,3,-3,0],bass:[0,4,8,11,14],arp:[0,3,4,8,9,11,14],
    call:[[0,0],[4,4],[6,3],[8,2],[10,1],[11,2],[14,4]],answer:[[0,5],[3,7],[6,5],[8,4],[12,2],[14,0]]
  },
  tavern: {
    root:62, mode:'major', bpm:84, beats:12, lead:'lute', reply:'flute',
    chords:[0,-2,-4,-3,2,-2,-3,0], bass:[0,8], arp:[0,4,6,8,10],
    call:[[0,2],[3,4],[5,5],[6,4],[8,2],[10,1]],
    answer:[[0,0],[4,2],[6,4],[9,1],[10,2]]
  },
  cellar: {
    root:60, mode:'dorian', bpm:71, beats:12, lead:'flute', reply:'lute',
    chords:[0,-3,2,-1,0,3,-1,0], bass:[0,3,6,9], arp:[2,4,7,10],
    call:[[0,0],[4,4],[8,3],[10,2]], answer:[[2,2],[5,4],[6,5],[10,4]]
  },
  forge: {
    root:59, mode:'minor', bpm:97, beats:16, lead:'keys', reply:'harp',
    chords:[0,3,2,-1,0,-2,3,-3], bass:[0,6,10], arp:[0,3,6,8,11,14],
    call:[[0,0],[3,2],[6,4],[8,2],[11,4],[14,7]],
    answer:[[0,5],[2,4],[5,2],[6,1],[8,2],[12,0]]
  },
  snow: {
    root:62, mode:'lydian', bpm:68, beats:16, lead:'harp', reply:'bell',
    chords:[0,1,0,-2,-3,1,-2,0], bass:[0], arp:[0,4,7,10,14],
    call:[[0,4],[4,7],[8,6],[10,4],[12,2]], answer:[[2,2],[6,4],[9,3],[10,2],[14,0]]
  },
  vault: {
    root:59, mode:'rift', bpm:78, beats:14, lead:'bell', reply:'flute',
    chords:[0,2,3,-1,-3,2,-1,0], bass:[0,8], arp:[0,4,6,8,12],
    call:[[0,0],[4,2],[7,4],[8,7],[12,5]], answer:[[0,4],[4,1],[6,2],[10,0]]
  },
  folk: {
    root:62, mode:'mix', bpm:111, beats:12, lead:'lute', reply:'flute',
    chords:[0,-1,3,0,0,-1,-3,0], bass:[0,6,10], arp:[0,3,4,6,9,10],
    call:[[0,0],[2,2],[4,3],[5,4],[6,7],[8,4],[10,2]],
    answer:[[0,4],[3,2],[4,1],[6,0],[9,1],[10,2]]
  },
  machine: {
    root:58, mode:'dorian', bpm:116, beats:16, lead:'keys', reply:'lute',
    chords:[0,0,-3,-1,3,0,-1,2], bass:[0,3,6,10,14], arp:[0,3,6,8,11,15],
    call:[[0,0],[3,4],[6,2],[7,1],[9,0],[12,4],[14,5]],
    answer:[[0,4],[2,2],[5,0],[7,2],[8,4],[11,3],[12,2]]
  },
  frost: {
    root:60, mode:'minor', bpm:106, beats:16, lead:'keys', reply:'bell',
    chords:[0,-2,3,-3,0,-1,-2,-3], bass:[0,2,8,12], arp:[0,2,4,8,10,12,14],
    call:[[0,7],[3,6],[4,4],[6,5],[8,4],[12,2],[14,0]],
    answer:[[0,0],[4,4],[7,2],[8,0],[10,1],[12,2]]
  },
  keeperVoid: {
    root:59, mode:'dorian', bpm:124, beats:12, lead:'lute', reply:'flute',
    chords:[0,-1,3,0,-3,2,-1,0], bass:[0,4,6,9], arp:[0,2,4,6,8,10],
    call:[[0,4],[1,5],[2,4],[4,0],[6,2],[8,4],[9,7],[11,6]],
    answer:[[0,4],[3,0],[4,2],[6,4],[8,2],[10,0]]
  },
  baron: {
    root:60, mode:'phrygian', bpm:132, beats:16, lead:'keys', reply:'bell',
    chords:[0,1,0,-2,3,1,-1,0], bass:[0,3,6,8,11,14], arp:[0,3,6,8,10,11,14],
    call:[[0,0],[1,1],[3,0],[6,4],[8,7],[11,4],[14,2]],
    answer:[[0,0],[3,2],[5,1],[6,0],[8,4],[10,3],[11,2],[14,0]]
  },
  lich: {
    root:62, mode:'minor', bpm:128, beats:16, lead:'flute', reply:'keys',
    chords:[0,2,-2,3,-3,-1,-2,0], bass:[0,4,8,10,14], arp:[0,2,5,6,8,10,12,14],
    call:[[0,7],[4,5],[6,4],[8,2],[11,3],[12,4]],
    answer:[[0,5],[3,4],[4,2],[7,3],[8,4],[11,1],[12,0]]
  },
  archon: {
    root:60, mode:'minor', bpm:136, beats:14, lead:'bell', reply:'keys',
    chords:[0,-2,2,-1,3,-3,-2,0], bass:[0,2,6,8,12], arp:[0,2,4,6,7,8,10,12],
    call:[[0,0],[2,4],[3,7],[4,6],[6,4],[8,2],[10,1],[12,0]],
    answer:[[0,7],[3,2],[4,4],[7,6],[8,7],[10,5],[11,4],[12,2]]
  }
}

// Семейство, транспозиция в полутонах, поправка темпа и основной инструмент.
const cast = {
  caskCap:['folk',-3,4,'lute'],coinFox:['folk',3,2,'keys'],corkBaron:['folk',2,1,'harp'],
  coinPaw:['folk',3,4,'bell'],dregsImp:['folk',-2,5,'keys'],
  twinRam:['machine',-5,1,'harp'],steelNeedle:['machine',1,5,'bell'],railChief:['machine',-3,4,'keys'],
  arcTurret:['machine',-1,5,'lute'],pressureJet:['machine',2,2,'flute'],
  iceWarden:['frost',-4,2,'keys'],frostOwl:['frost',-1,3,'flute'],iceConductor:['frost',-3,3,'bell'],
  auroraHarp:['frost',3,2,'harp'],snowPiper:['frost',-2,6,'flute'],
  vatGuard:['folk',-1,5,'keys'],yeastMouse:['folk',2,3,'flute'],barleyMoth:['folk',2,5,'bell'],
  cupMimic:['folk',1,3,'lute'],cloveCrow:['folk',-2,2,'flute'],taxFerret:['folk',1,4,'harp'],sodaGiant:['folk',-4,-3,'keys'],
  riveter:['machine',-3,1,'lute'],windKey:['machine',2,5,'keys'],steamCrab:['machine',1,3,'harp'],
  wireAsp:['machine',0,4,'bell'],opticDrone:['machine',3,4,'flute'],ironHarp:['machine',-2,4,'harp'],slagOwl:['machine',-1,5,'flute'],
  iceSquire:['frost',-2,2,'keys'],lampKeeper:['frost',-1,2,'harp'],iceStoat:['frost',1,5,'lute'],
  snowglass:['frost',3,0,'bell'],mistHare:['frost',2,4,'flute'],throneLynx:['frost',-3,1,'harp'],lensKnight:['frost',0,2,'bell'],
  corkKnight:['folk',2,2,'lute'],flagTotem:['folk',-1,4,'harp'],bottleImp:['folk',3,6,'bell'],
  fuseGoblin:['folk',-2,5,'lute'],tavernBailiff:['folk',-3,1,'keys'],cellarOgre:['folk',-4,-6,'harp'],
  slagHound:['machine',2,6,'harp'],coilPilot:['machine',1,5,'bell'],reagentGolem:['machine',-3,-4,'keys'],
  sparkLeech:['machine',4,6,'flute'],manaDiver:['machine',-1,0,'harp'],rackWarden:['machine',-2,1,'lute'],
  iceHerald:['frost',3,5,'harp'],frostMage:['frost',-1,5,'keys'],bellBat:['frost',2,6,'bell'],
  sleetCat:['frost',0,5,'lute'],winterDame:['frost',1,-2,'flute'],avalanche:['frost',-4,-4,'keys'],
  bodyguard:['folk',1,1,'lute'],shaman:['folk',-1,-1,'flute'],pickpocket:['folk',1,8,'harp'],
  beetle:['folk',2,3,'bell'],brewer:['folk',-3,3,'lute'],duelist:['folk',-2,6,'keys'],
  bastion:['machine',-2,-4,'keys'],welder:['machine',3,4,'lute'],bombardier:['machine',1,6,'bell'],
  saw:['machine',4,3,'keys'],magnet:['machine',0,2,'harp'],mirrorGolem:['machine',-2,-1,'keys'],
  mammoth:['frost',-4,-3,'harp'],cantor:['frost',1,3,'flute'],frostFox:['frost',2,4,'harp'],
  snowdrift:['frost',-2,-3,'keys'],wisp:['frost',3,4,'bell'],revenant:['frost',-3,2,'keys'],
  rat:['folk',0,3,'lute'], goblin:['folk',-2,7,'flute'], barrel:['folk',-5,-3,'lute'],
  slime:['folk',-3,-6,'harp'], imp:['folk',2,5,'flute'], boar:['folk',-2,0,'lute'],
  mimic:['folk',1,0,'keys'], bouncer:['folk',-4,-2,'lute'],
  drone:['machine',2,2,'keys'], gear:['machine',0,0,'lute'], bomb:['machine',3,5,'keys'],
  smith:['machine',-1,-3,'lute'], spider:['machine',5,4,'harp'], automaton:['machine',1,1,'keys'],
  siege:['machine',-2,-5,'keys'], engineer:['machine',4,3,'lute'],
  ghost:['frost',-1,-2,'keys'], raven:['folk',0,3,'flute'], wolf:['folk',-3,1,'lute'],
  risen:['frost',2,2,'keys'], witch:['frost',3,-3,'keys'], icicle:['frost',4,2,'bell'],
  dragon:['frost',-2,0,'keys'], yeti:['folk',-5,-3,'lute'],
  prism:['frost',5,1,'bell']
}
const bosses=['keeperVoid','baron','lich','archon']
const orchestras={
  cellar:['keeperVoid','dealer','cooper','ledger'],
  forge:['baron','conductor','midnight','smelter','loom','crucible'],
  snow:['lich','oracle','winterStag','bellringer','falconer','glassQueen'],
  harbor:['corsair','tideQueen','leviathan'],
  greenhouse:['queenBee','briarDuchess','orchidHunter'],
  hearth:['goldSmith','emberPhoenix'],library:['inkJudge','lastReader'],vault:['archon']
}
const bossProfile=Object.fromEntries(Object.entries(orchestras).flatMap(([name,ids])=>ids.map(id=>[id,name])))
const maps = ['cellar','forge','snow','vault']
const battleThemes={cellar:'folk',forge:'machine',snow:'frost',vault:'vault',harbor:'undertow',greenhouse:'pollen',hearth:'bellows',library:'paperStorm'}
const homeThemes={murloc:'reef',dragon:'roost',pirate:'tide',pack:'trail',mech:'workshop',alchemist:'distillery',chrono:'pendulum'}
// Время первого отражения и частота среза в герцах.
const spaces={
  tavern:[.12,2230],shop:[.094,2850],rest:[.126,1760],event:[.181,1910],
  cellar:[.137,1820],forge:[.081,3200],snow:[.218,2680],harbor:[.171,2020],
  greenhouse:[.151,3010],hearth:[.103,1610],library:[.207,2080],vault:[.243,2390],
  boss:[.21,2450],resultWin:[.212,2520],resultLoss:[.159,1770]
}
const bridges={
  major:[-2,2,3,0,1,-2,3,4],minor:[2,-2,3,-1,2,1,-3,4],
  mix:[3,-1,1,3,-2,2,4,-1],dorian:[3,2,-1,0,3,-3,1,4],
  phrygian:[1,3,-2,1,4,3,-1,1],lydian:[4,3,1,2,-2,3,1,4],
  rift:[-3,1,4,2,-2,1,4,-1]
}
for(const {id,biome,type} of biomeFoes){
  if(type==='boss')continue
  const phrase=hash(id)
  cast[id]=[battleThemes[biome],phrase%7-3,(phrase>>>4)%9-4,['harp','keys','bell','flute','lute'][(phrase>>>12)%5]]
}
const mod = (n,k)=>(n%k+k)%k
function hash(text){
  let h=0x811c9dc5
  for(const c of text)h=Math.imul(h^c.charCodeAt(0),0x01000193)
  return h>>>0
}

// В Гранях меняются только партии пульса и арпеджио, без дополнительных нот.
const facetParts={mirror:['cello','flute'],clock:['keys','pizz'],prisms:['harp','bell']}

// Генератор не трогает игровой RNG. Карта, лавка и меню сохраняют фразу при перерисовке.
export function scoreFor({place='home',act=1,hero='',biome='',enemy='',type='fight',phase=1,seed='',won=false,facet}={}){
  const intro=place==='bossIntro',fight=place==='battle'||intro,map=place==='map'
  const boss=fight&&(intro||!!bossProfile[enemy]||type==='boss'),elite=fight&&!boss&&type==='elite'
  const second=boss&&!intro&&phase===2
  const family=cast[enemy]||['folk',0,0,'lute']
  const region=biome==='citadel'?'snow':battleThemes[biome]?biome:maps[act-1]||'cellar'
  const theme=boss?(bossProfile[enemy]?enemy:bosses[act-1]||bosses[0]):
    fight?(biome||!cast[enemy]?battleThemes[region]:family[0]):map?region:
    place==='result'?(won?'resultWin':'resultLoss'):
    ['shop','rest','event','resultWin','resultLoss'].includes(place)?place:homeThemes[hero]||'tavern'
  const profile=boss?bossProfile[theme]:region
  const space=boss?'boss':map||fight?region:spaces[theme]?theme:'tavern'
  const key=fight?[theme,act,enemy,type,intro?'intro':second?2:1,seed].join('/'):theme==='event'?theme+'/'+region:theme
  const motif=hash(fight?[enemy,act,seed].join('/'):theme)
  const score={...themes[theme],theme,key,profile,space:spaces[space],map,fight,elite,boss,intro,second,motif,
    grand:boss&&(act>=3||profile==='snow'||theme==='archon')}
  if(theme==='archon'&&Object.hasOwn(facetParts,facet)){
    score.facet=facet
    score.key+='/'+facet
  }
  if(theme==='event'){
    score.root=themes[region].root
    score.mode=themes[region].mode
  }
  if(hero==='pirate'&&(map||fight)){
    score.key+='/pirate'
    score.sea=true
    if(!boss)score.reply=score.lead==='lute'?'flute':'lute'
  }
  if(hero==='mech'&&(map||fight&&!boss)){
    score.key+='/mech'
    score.reply=score.lead==='keys'?'harp':'keys'
    score.arp=[...new Set([...score.arp,3,score.beats-3])].sort((a,b)=>a-b)
  }
  if(fight&&!boss){
    const shift=motif%5-2
    score.root+=family[1]+shift
    score.bpm+=family[2]+((motif>>>4)%7-3)+(act-1)*3+(elite?15:0)+(theme==='vault'?28:0)
    score.lead=family[3]
    if(score.reply===score.lead)score.reply=theme==='folk'?'lute':'bell'
    // В другом бою меняются лад, расположение аккордов и синкопы баса.
    if((motif>>>7)&1&&theme!=='vault')score.mode=theme==='folk'?'major':theme==='frost'?'phrygian':'minor'
    const chords=score.chords.slice()
    if((motif>>>8)&1)chords[1]=theme==='folk'?-2:chords[5]
    if((motif>>>9)&1)[chords[2],chords[6]]=[chords[6],chords[2]]
    if((motif>>>10)&1)chords[4]=chords[2]
    score.chords=chords.map(n=>score.mode==='major'&&n===-1?-3:n)
    const offbeat=1+((motif>>>11)%(score.bass.length-1))
    score.bass=score.bass.map((s,i)=>i===offbeat?s+((motif>>>15)&1?1:-1):s)
    if((motif>>>16)&1)[score.call,score.answer]=[score.answer,score.call]
  }
  if(hero==='pack'&&(theme==='trail'||map||fight||place==='shop')){
    score.pack=true
    // Сохраняем гармонию и мелодии боссов. Фразы стаи вплетаются в паузы.
    if(theme!=='trail'){
      score.key+='/pack'
      if(!boss)score.reply='pipe'
    }
  }
  if(hero==='dragon'&&(theme==='roost'||map||fight)){
    score.roost=true
    if(map||fight)score.key+='/dragon'
    if(!boss&&theme!=='roost')score.reply='horn'
  }
  if(hero==='murloc'&&(map||fight&&!boss&&!elite)){
    score.reef=true
    score.key+='/murloc'
  }
  score.bridgeChords=bridges[score.mode]
  if(second)score.bpm+=score.grand?18:16
  return score
}

function pitch(score,degree){
  return score.root+modes[score.mode][mod(degree,7)]+Math.floor(degree/7)*12
}
const at=(values,n)=>values[mod(n,values.length)]
const notes = (pattern,i,length)=>(pattern[i+1]??length)-pattern[i]

// У каждой фактуры свой порядок ступеней и своя артикуляция.
// Сильные доли в 7/8 группируем как 3 + 2 + 2.
const figures={
  cellar:['lute',[2,4,0,2,7,4]],forge:['keys',[0,0,4,0,2,0,4,7]],
  snow:['harp',[0,4,7,9,7,4]],harbor:['lute',[0,4,2,7,4,2]],
  greenhouse:['harp',[2,7,4,9,7,2]],hearth:['staccato',[0,1,0,4,0,1,4]],
  library:['pizz',[0,4,2,0,7,6]],vault:['organ',[0,4,0,7,4,2]],
  shop:['lute',[2,4,7,4,2,4]],rest:['lute',[0,4,7,2,4]],
  event:['harp',[0,4,2,7]],resultWin:['harp',[0,2,4,7,9,7,4,2]],
  resultLoss:['harp',[0,4,7,4,2]],workshop:['keys',[0,2,0,4,7,4]],
  pendulum:['pizz',[0,4,0,2,4,2]],distillery:['harp',[0,4,3,7,9]],
  reef:['lute',[0,4,2,0,7,4]],tavern:['lute',[0,2,4,7,4,2]]
}
const colors={cellar:'lute',forge:'keys',snow:'organ',vault:'choir',harbor:'flute',greenhouse:'pizz',hearth:'horn',library:'harp'}
const accents={12:[0,6],14:[0,6,10],16:[0,4,8,12]}

// Восьмые в погребе и гавани идут по три. В 7/8 опоры приходятся на 0, 6 и 10.
// В бридже смещаем синкопы, но не останавливаем пульс.
const grooves={
  12:{kick:[0,4,6,10],turn:[0,2,5,6,8,11],back:[3,9],breaks:[3,8,10],bass:[0,3,6,9]},
  14:{kick:[0,4,6,10,13],turn:[0,3,5,6,9,10,12],back:[3,8,12],breaks:[4,7,11],bass:[0,4,6,8,10,12]},
  16:{kick:[0,3,8,10],turn:[0,2,6,8,11,14],back:[4,12],breaks:[3,7,12],bass:[0,3,6,8,11,14]}
}
const facetRiffs={
  chaos:[0,4,1,0,4,7,4],mirror:[0,2,4,7,4,2,0],
  clock:[0,0,4,0,4,0,4],prisms:[0,4,7,9,11,9,4]
}
const risingStrings=[0,2,4,7,4,7,9,11]
const brassCalls=[[4,2,0,-3],[0,2,4,7]]
function drumFill(add,beats){
  for(let i=0;i<4;i++)add(i===1||i===3?'timpani':'snare',beats-4+i,i===3?-14:-10,.84,.075+i*.019,-.22)
  add('snare',beats-1.5,-7,.45,.089,.22)
}

function battleBand(score,bar,add){
  const {beats,profile,second,elite,facet,theme}=score
  const phrase=bar%8,bridge=bar%32>=16&&bar%32<24,returning=bar%32>=24
  const fill=phrase===7||second&&phrase===3
  const metal=profile==='forge'||profile==='hearth'
  const gothic=profile==='snow'||profile==='library'
  const archon=theme==='archon'
  const sea=profile==='harbor'||profile==='cellar'
  const meter=grooves[beats],middle=beats===16?8:6
  const kick=bridge?meter.turn:meter.kick
  const double=second||metal||archon
  if(!phrase)add('crash',0,7,5,elite ? .073:.112,.22)
  for(const s of kick)add('kick',s,-14,1.3,s===0 ? .148:.128)
  if(double){
    add('kick',1,-14,.86,.11)
    add('kick',middle+1,-14,.86,.113)
  }
  for(const s of bridge?meter.breaks:meter.back){
    if(!fill||s<beats-4)add('snare',s,-7,1,.124,.22)
  }
  add('timpani',0,-14,1.8,.118,-.22)
  add('timpani',middle,-10,1.5,.099,-.22)
  if(archon||gothic)add('timpani',middle-2,-14,1.3,.082,.22)
  if(archon&&!fill)add('timpani',10,-14,1.4,.109,-.22)
  if(second&&bar%32===0){
    add('snare',.5,-7,.55,.092,-.22)
    add('timpani',1,-10,1,.105)
  }
  if(fill)drumFill(add,beats)
  for(let s=0;s<beats;s+=second?1:2){
    const open=s===beats-2&&!fill
    add('hat',s,7,open?1.35:.54,open ? .06:s%2 ? .028:.047,.45)
  }

  // Две короткие медные реплики по краям фразы. Во второй фазе они сходятся в противодвижении.
  const call=brassCalls[bar%2]
  add('brass',0,call[0]-7,1.38,.094,.22)
  if(!phrase)add('brass',0,-7,1.3,.072,-.22)
  add('brass',bridge?middle-1:middle,call[2]-(bridge?0:7),1.22,.084,-.22)
  if(second){
    add('brass',3,call[1]-7,.94,.077,-.22)
    add('brass',beats-2,call[3],1.12,.084,.22)
  }
  // Низкую педаль прерывает синкопа. Между ударами баса слышны короткие смычки.
  const pedal=metal||archon||second
  const riff=archon?facetRiffs[facet||'chaos']:figures[profile][1]
  for(let i=0;i<meter.bass.length;i+=pedal?1:2){
    const d=i%2?at(riff,i+bar%2):0
    add('drive',meter.bass[i],d-14,metal?1.24:.93,pedal ? .086:.058)
  }
  if(second){
    add('drive',1,-10,.7,.073)
    add('drive',middle+1,-10,.7,.073)
  }
  for(let s=0;s<beats;s+=second||gothic?1:2){
    const i=s>>1
    const d=bridge?at(risingStrings,i+phrase):at(riff,i)
    const degree=s%2?at(riff,i+1)-7:d-7
    add('staccato',s,degree+(returning&&s%4===0?7:0),s%2 ? .56:.82,s%2 ? .046:.063,s%4 ? .22:-.22)
  }
  // Рисунок Архонта отражается, тикает или рассыпается по октавам. Число голосов не меняется.
  if(archon){
    const timbres=facetParts[facet]
    for(let i=0;i<score.arp.length;i++){
      const s=score.arp[i]
      const voice=timbres?.[facet==='mirror'?Number(s>=7):i%2]||'organ'
      add(voice,s,at(riff,i)-(facet==='prisms'||facet==='mirror'&&s>=7?0:7),facet==='clock' ? .56:1.04,.049,i%2 ? .45:-.45)
    }
  }else if(metal){
    for(const s of meter.back)add('anvil',s,-7,1,.066,.45)
    for(const s of [2,middle+2,beats-1])add('keys',s,s===2?4:0,.74,.069,-.45)
  }else if(gothic){
    add('bell',middle,7,1.2,.068,.45)
    for(const s of [2,middle,beats-2])add('organ',s,s===middle?0:-3,1.54,.064,.22)
    if(profile==='library')add('keys',middle+1,4,1.25,.076,-.22)
  }else if(sea){
    for(const s of [2,5,8,11])add('lute',s,s%2?4:2,.82,.078,.45)
    if(profile==='cellar')add('drum',middle+2,-7,1,.079,-.22)
  }else{
    add('flute',5,7,1.7,.085,.45)
    add('horn',9,-3,1.56,.082,-.45)
  }
  if(gothic||archon)add('organ',0,-7,beats-.3,.052,-.45)
  if(second||gothic||score.grand){
    // Хор вступает следом за медью, когда освободились голоса коротких ударов.
    add('choir',.5,7,beats-1,.05,.45)
    add('choir',middle+.5,bridge?11:0,beats-middle-.8,.042,-.45)
  }else add('pad',0,2,beats-.4,.044,.45)
}

export function arrangeBar(score,bar){
  const {beats,theme,elite,boss,fight,map,profile,motif,pack}=score
  const facet=facetParts[score.facet]
  const half=beats/2,strong=accents[beats]
  const section=Math.floor(bar/8)%4,bridge=section===2,develop=section===1,returning=section===3
  const end=bar%8===7,answer=bar%2===1,thin=map&&returning&&bar%8>=6
  const harmonic=bar<0?(bar===-2?0:4):at(bridge?score.bridgeChords:score.chords,bar)
  const events=[]
  const action=boss||elite
  const add=(voice,step,degree,length,level,pan=0,lead=false)=>{
    let note=pitch(score,harmonic+degree)
    const floor=fight?31:voice==='bass'?41:voice==='horn'||voice==='cello'?52:49
    while(note<floor)note+=12
    while(note>93)note-=12
    const weight=step===0?1.07:strong.includes(step)?1:step%2===0 ? .91:.83
    const event={voice,step,note,length,level:level*weight,pan}
    if(lead)event.lead=true
    events.push(event)
  }
  const done=()=>events.sort((a,b)=>a.step-b.step)
  const line=answer?score.answer:score.call
  const clock=profile==='forge'||profile==='hearth'
  // В комиксе слышны опорные ноты той же мелодии и тихий отсчёт.
  if(score.intro){
    add('bass',0,-14,beats-.3,.073)
    add('organ',0,-7,beats,.053,-.22)
    add('choir',.09,-3,beats-.2,.036,.22)
    for(let s=0;s<beats;s+=2){
      const tone=facet?facet[s%4?1:0]:clock?'keys':'staccato'
      const rise=bar%4===3&&s>=half
      add(tone,s,rise?Math.floor((s-half)/2)-3:s%4?-3:-7,score.facet==='clock' ? .55:1,rise ? .063:.038,s%4 ? .22:-.22)
    }
    line.forEach(([s,d],i)=>{
      if(!(i%2))add(bridge?'harp':'organ',s,d,Math.min(3.8,beats-s),.052,.22,true)
    })
    return done()
  }
  // Два такта фанфар при прямом входе. После комикса и перед элитой звучит только разгон.
  if(bar<0){
    const first=bar===-2
    add('bass',0,-14,beats-.3,.117)
    add(boss?'organ':'pad',0,-7,beats,.067,-.22)
    add('timpani',0,-14,3,.134)
    score.call.slice(0,4).forEach(([s,d])=>add(first?'horn':'brass',s,d-7,1.9,.104,.22,true))
    if(first)add('choir',half,4,half,.062,.45)
    else{
      for(let s=0;s<beats;s+=2)add('staccato',s,s%4?-3:-7,1.3,.069,-.45)
      drumFill(add,beats)
    }
    return done()
  }

  // Бас и главная мелодия первыми занимают голоса на сильной доле.
  const walk=at([[0,2,4,5],[0,4,7,4],[0,0,4,2]],motif>>>18)
  const bass=bridge?(fight?[0,3,half,beats-3]:[0,half]):score.bass
  bass.forEach((s,i)=>{
    const tone=i===0?0:map&&profile==='cellar'?at([0,2,4,answer?3:5],i):at(walk,i+bar%2)
    const span=notes(bass,i,beats)
    add('bass',s,tone-14,span*(action ? .5:theme==='shop' ? .54:clock ? .67:.86),action ? .094:fight ? .128:theme==='event' ? .063:.091)
  })
  const swap=bar%4>=2||develop&&answer
  const solo=bridge?(fight?'cello':score.lead==='flute'?'harp':'flute'):swap?score.reply:score.lead
  const melody=end||bar%8===3?line.filter(([s])=>s<beats-4).concat([[beats-4,end?0:4]]):line
  melody.forEach(([s,d],i)=>{
    if(bridge&&i===0&&!fight)return
    if(develop&&i===1)d+=d<4?2:-2
    if(fight&&!boss&&i===2&&((motif>>>21)&1))d=d>=4?2:4
    const span=(melody[i+1]?.[0]??beats)-s
    const low=solo==='cello'||solo==='horn'||solo==='brass'
    const degree=d+(low?-7:bridge?7:0)
    const length=theme==='event'?Math.min(span,1.8):span*(end ? .78:.92)
    add(solo,s,degree,length,(action ? .137:fight ? .123:.102)*(thin ? .72:1),-.12,action)
    if(develop&&i===1&&span>=2)add('harp',s+span-.5,degree+1,.48,.052,.22)
  })

  // Реплики героев сохраняют тональность, темп и солиста босса.
  if(score.roost||pack){
    add('cello',0,-7,half-.18,.051,-.22)
    add('cello',half,end?-7:-3,half-.32,.042,.22)
    if(pack&&bar%4===0){
      for(const s of [half,half+2])add('pipe',s,11,1.3,theme==='trail' ? .065:.053,.45)
    }else if(bar%4===(pack?1:0)){
      add('horn',0,-7,3.8,.062,-.45)
      add('horn',4,-3,half-.4,.054,-.22)
    }
  }
  if(score.sea&&!answer){
    add('lute',half,4,1.2,.056,-.3)
    add('lute',half+2,2,1,.045,-.1)
    add('flute',beats-2,7,1.8,.046,.38)
  }
  if(theme==='reef'&&!answer)add('bell',half,7,1.6,.044,.38)
  if(score.reef&&bar%4===0){
    add('pizz',half-2,2,.8,.046,-.22)
    add('pizz',half-1,4,.8,.043,-.22)
    add('bell',half,7,1.6,.036,.38)
  }

  if(action){
    battleBand(score,bar,add)
    return done()
  }
  const choir=theme==='resultWin'||profile==='vault'&&(map||fight)
  const church=(map||fight)&&(profile==='snow'||profile==='vault')
  const bed=choir?'choir':church?'organ':'pad'
  const sustain=theme==='event'?half:beats-.16
  for(const [i,tone] of [0,2,4].entries()){
    const octave=harmonic+tone>2?-7:0
    add(i===0&&church?'organ':bed,i*.055,tone+octave,sustain,(fight ? .036:.028)*(thin ? .7:1),[-.45,.22,.45][i])
  }
  const style=fight||map?profile:theme
  const [instrument,pattern]=figures[style]||figures.tavern
  const arp=bridge?(fight?[0,1,4,half,half+1,beats-2]:[0,3,half+1,beats-2]):score.arp
  arp.forEach((s,i)=>{
    if(thin&&i%2)return
    const voice=bridge?(fight?'staccato':'harp'):instrument
    const d=bridge?at([7,4,2,0],i):at(pattern,i+(fight?motif%3:0))
    const offset=i%2&&!clock&&!fight ? .12:0
    const octave=fight||voice==='organ'?7:0
    const length=Math.min(3.2,notes(arp,i,beats)+.28)
    add(voice,s+offset,d-octave,length,fight ? .055:.043,i%2 ? .22:-.22)
  })
  if(develop||returning&&!thin){
    const counter=fight?'horn':theme==='resultLoss'?'cello':theme==='pendulum'?'keys':'harp'
    for(const [i,s] of [2,half+1,beats-2].entries()){
      add(counter,s,at(answer?[4,2,0]:[2,4,7],i)-(fight?7:0),1.85,fight ? .063:.044,.45)
    }
    if(develop)add(instrument,beats-1,4,.86,.036,-.45)
  }

  if(!fight){
    if(theme==='shop'){
      for(const s of [2,6,10,14])add('brush',s,0,.7,.027,.22)
      add('pizz',half,-3,1,.068,-.22)
    }else if(theme==='event'){
      add(colors[profile],half,2,2.1,.048,-.45)
      if(!answer)add('bell',beats-3,7,1.2,.039,.45)
    }else if(theme==='rest')add('harp',half,7,3,.049,.45)
    else if(theme==='resultWin')add('bell',half,7,2,.07,.45)
    else if(theme==='cellar'){
      for(const s of [0,5,9])add('wood',s,-7,.8,.034,-.22)
    }else if(theme==='forge'){
      for(let s=0;s<beats;s+=2)add('wood',s,s%4?0:-7,.7,.036,s%4 ? .22:-.22)
      add('anvil',answer?12:4,-7,1,.046,-.45)
    }else if(theme==='harbor'){
      add('horn',half,-7,half-.35,.067,-.45)
      if(bar%4===0)add('bell',0,-7,3,.064,.22)
    }else if(theme==='greenhouse'){
      for(const s of [2,7,10])add('pizz',s,s===7?4:2,1.5,.053,.22)
      add('flute',half,4,3,.041,-.45)
    }else if(theme==='hearth'){
      add('horn',0,-7,half,.071,-.22)
      for(const s of strong)add('anvil',s,-7,1.6,s ? .052:.077,.22)
    }else if(theme==='library'){
      add('flute',answer?3:half,answer?4:7,3.5,.052,.45)
      add('keys',beats-3,2,1.6,.049,-.22)
    }else if(theme==='vault')add('bell',half,11,2,.056,.45)
    else if(!map&&theme!=='resultLoss'){
      add('brush',half,0,.9,.02,.22)
      if(theme==='workshop')add('wood',beats-2,-7,.8,.033,-.22)
    }
    if(end){
      const voice=theme==='event'?'pizz':theme==='forge'?'keys':'harp'
      for(const [i,d] of [4,2,0].entries())add(voice,beats-3+i,d,.9,thin ? .028:.047,.22)
    }
  }else{
    const pulse=beats===14?strong:[0,half]
    for(const s of pulse)add('drum',s,s===0?-14:-10,1.8,s ? .094:.132)
    if(clock){
      add('anvil',beats-2,-7,1.8,.074,.45)
      for(let s=1;s<beats;s+=4)add('wood',s,0,.7,.052,-.22)
    }else if(profile==='snow')add('bell',half,7,1.5,.069,.45)
    else if(profile==='greenhouse')add('flute',half-1,7,3,.081,.22)
    else if(profile==='harbor')add('lute',half+1,4,2,.079,.45)
    else if(profile==='library')add('keys',half,4,2,.081,-.22)
    const hit=clock?'wood':'brush'
    for(let s=2;s<beats;s+=develop?2:4)add(hit,s,0,.75,.038,.22)
    if(end){
      for(let i=0;i<4;i++)add(i===3?'timpani':'snare',beats-4+i,-14,.85,.05+.017*i,-.22)
    }
  }
  return done()
}

// Гармоники от основной частоты вверх. Бас слышен и на маленьком динамике.
const harmonics={
  horn:[1,.32,.12,.038,.016],cello:[1,.43,.14,.053,.021,.009],
  pipe:[1,.065,.114,.019,.013],organ:[1,.68,.39,.29,0,.13,0,.08],
  brass:[1,.89,.76,.62,.48,.39,.31,.24,.14,.09,.06,.04],
  stab:[1,.93,.81,.72,.61,.5,.4,.32,.24,.19,.15,.11,.08,.05],
  drive:[1,.51,.73,.23,.36,.15,.22,.076,.1,.047,.061],
  staccato:[1,.62,.41,.32,.15,.19,.085,.048],pizz:[1,.47,.16,.093,.027],
  lute:[1,.34,.21,.115,.045,.02],harp:[1,.21,.09,.04,.021],
  pick:[.05,.35,.23,.47,.19,.1,.036],keys:[1,.46,.24,.14,.12,.08,.026],
  bass:[1,.46,.25,.072],flute:[1,.125,.047,.013],bell:[1,.071,.036],
  choir:[1,.24,.19,.16,.053,.025],pad:[1,.22,.07,.032],timpani:[1,.34,.13,.06]
}
const hz=midi=>440*Math.pow(2,(midi-69)/12)
function bank(ctx,output){
  const waves={}
  for(const [name,partials] of Object.entries(harmonics)){
    waves[name]=ctx.createPeriodicWave(new Float32Array(partials.length+1),new Float32Array([0,...partials]))
  }
  let x=0x5d63bfa2
  const frames=Math.floor(.4*ctx.sampleRate)
  const buffer=ctx.createBuffer(1,frames,ctx.sampleRate)
  const metal=ctx.createBuffer(1,frames,ctx.sampleRate)
  const data=buffer.getChannelData(0),ring=metal.getChannelData(0)
  // Корпус и атака записаны вместе. Каждый удар занимает один голос и в экономном режиме.
  const sample=seconds=>ctx.createBuffer(1,Math.ceil(seconds*ctx.sampleRate),ctx.sampleRate)
  const kick=sample(.18),snare=sample(.2),cymbal=sample(.95)
  const punch=kick.getChannelData(0),snap=snare.getChannelData(0),wash=cymbal.getChannelData(0)
  const response=frequency=>1-Math.exp(-2*Math.PI*frequency/ctx.sampleRate)
  const low=response(1650),mid=response(3200),high=response(9000)
  let base=0,body=0,edge=0
  for(let n=0;n<wash.length;n++){
    x^=x<<13;x^=x>>>17;x^=x<<5
    const noise=(x>>>0)/2147483648-1
    const t=n/ctx.sampleRate,w=2*Math.PI*t
    if(n<data.length){
      data[n]=noise
      ring[n]=.38*Math.sin(733*w)+.24*Math.sin(1197*w)+.15*Math.sin(2177*w)+.21*data[n]*Math.exp(-t*190)
    }
    if(n<punch.length){
      // Интеграл частоты. За 45 мс опускаемся с 145 до 48 Гц без скачка фазы.
      const a=48*w+2*Math.PI*97*.015*(1-Math.max(0,1-t/.045)**3)
      punch[n]=(.72*Math.sin(a)+.21*Math.sin(2*a)+.11*Math.sin(3*a))*Math.exp(-9*t)
        +.29*Math.sin(2500*w)*Math.exp(-415*t)
    }
    base+=low*(noise-base)
    body+=mid*(noise-body)
    edge+=high*(noise-edge)
    if(n<snap.length)snap[n]=(.57*Math.sin(210*w)+.17*Math.sin(337*w))*Math.exp(-25*t)
      +.96*(edge-base)*Math.exp(-7*t)
    wash[n]=1.36*(edge-body)+(.14*Math.sin(3361*w)+.09*Math.sin(4313*w)+.07*Math.sin(6079*w))*Math.exp(-13*t)
  }
  const tone=ctx.createBiquadFilter()
  tone.type='lowpass';tone.frequency.value=4900;tone.Q.value=-2
  const warmth=ctx.createBiquadFilter()
  warmth.type='peaking';warmth.frequency.value=3750;warmth.Q.value=.85;warmth.gain.value=-2.4
  const clean=ctx.createBiquadFilter()
  clean.type='highpass';clean.frequency.value=130;clean.Q.value=-3
  const bass=ctx.createBiquadFilter()
  bass.type='highpass';bass.frequency.value=62;bass.Q.value=-3
  const dry=ctx.createGain()
  dry.gain.value=.74
  clean.connect(tone)
  bass.connect(tone)
  tone.connect(warmth).connect(dry).connect(output)

  // Общая шина риффа. Насыщение применяется к сумме нот до среза верхних гармоник.
  const drive=ctx.createWaveShaper?.()||ctx.createGain()
  const curve=new Float32Array(2049)
  for(let i=0;i<curve.length;i++)curve[i]=.21*Math.tanh(7*(i/1024-1))
  drive.curve=curve
  const cabinet=ctx.createBiquadFilter()
  cabinet.type='lowpass';cabinet.frequency.value=2400;cabinet.Q.value=-2
  drive.connect(cabinet)
  let driveOut
  function release(low){
    if(driveOut===low){cabinet.disconnect();driveOut=null}
  }

  // При смене режима переподключаем те же пять каналов, в том числе для длинных нот.
  const positions=[-.45,-.22,0,.22,.45],inputs=positions.map(()=>ctx.createGain())
  const panners=[]
  let light,voiceLimit,room,damp,reflection,space=spaces.tavern
  function acoustic(next){
    space=next
    if(!light){
      room.delayTime.setTargetAtTime(space[0],ctx.currentTime,.12)
      damp.frequency.setTargetAtTime(space[1],ctx.currentTime,.12)
    }
  }
  function setLight(eco,mobile){
    voiceLimit=eco?12:mobile?16:22
    const enabled=eco||mobile
    if(light===enabled)return
    light=enabled
    if(!light&&!room){
      if(ctx.createStereoPanner)for(const position of positions){
        const pan=ctx.createStereoPanner()
        pan.pan.value=position
        panners.push(pan)
      }
      room=ctx.createDelay(.3)
      room.delayTime.value=space[0]
      damp=ctx.createBiquadFilter()
      damp.type='lowpass';damp.frequency.value=space[1];damp.Q.value=-3
      reflection=ctx.createGain()
      reflection.gain.value=.105
    }
    inputs.forEach((lane,i)=>{
      lane.disconnect()
      if(light||!panners.length){
        panners[i]?.disconnect()
        lane.connect(clean)
      }else lane.connect(panners[i]).connect(clean)
    })
    if(light&&room){
      clean.disconnect(room)
      room.disconnect();damp.disconnect();reflection.disconnect()
    }else if(!light){
      clean.connect(room).connect(damp).connect(reflection).connect(output)
      room.delayTime.setValueAtTime(space[0],ctx.currentTime)
      damp.frequency.setValueAtTime(space[1],ctx.currentTime)
    }
  }

  // Занятость измеряем по времени AudioContext. onended может прийти уже после следующей ноты.
  const until=new Float64Array(22),priority=new Uint8Array(until.length)
  // В длинном окне один голос может быть назначен несколько раз. Снимаем назначения
  // с конца, чтобы сохранить время затухания и приоритет уже звучащей ноты.
  function cancelFuture(part,time){
    while(part.future?.at(-1)?.time>time){
      const {source,slot,before,front}=part.future.pop()
      source.stop(time)
      until[slot]=before
      priority[slot]=front
    }
  }
  // При возврате из меню фанфарам нужны два голоса, акценту второй фазы — десять.
  // Учитываем затухание предыдущей темы, сохраняя интервалы внутри новой.
  function bossStart(start,second){
    priority.fill(0)
    const needed=second?10:2
    return Math.max(start,until.slice().sort()[until.length-voiceLimit+needed-1])
  }
  function play(part,note,time,tick){
    const {voice,note:midi,pan,level,length}=note
    const {boss,elite,second,beats}=part.score
    const action=boss||elite
    const front=action&&(note.lead||voice==='kick'||voice==='snare'||voice==='timpani'||voice==='crash'||
      voice==='hat'||voice==='brass'||voice==='drive'||voice==='pipe')
    // Занятые ударными и солистом голоса уже входят в резерв. Фон может взять остальные.
    let slot=-1,free=action?voiceLimit:Math.min(20,voiceLimit),playing=0,carry=0
    // Вторая фаза может войти на любой сильной доле. Через эту границу в
    // экономном режиме пропускаем не более двух длинных голосов сопровождения.
    let boundary=Infinity
    if(light&&boss&&!second&&!front&&voice!=='staccato'){
      let step=beats
      for(const s of accents[beats])if(s>note.step){step=s;break}
      boundary=time+(step-note.step)*tick-.01
    }
    for(let i=0;i<until.length;i++){
      if(until[i]<=time)slot=i
      else{
        free--;playing+=priority[i]
        if(!priority[i]&&until[i]>boundary)carry++
      }
    }
    const pulse=voice==='staccato'||voice==='bass'||voice==='anvil'||voice==='choir'
    const drop=part.transition&&part.bar===0&&note.step<1
    const reserve=drop?(light?10:15):(light?7:9)+Number(!pulse)
    if(free<=0||action&&!front&&(free+playing<=reserve||light&&free===1))return
    const f=hz(midi),duration=length*tick
    let lane=2
    if(pan)for(let i=0;i<positions.length;i++)if(Math.abs(pan-positions[i])<Math.abs(pan-positions[lane]))lane=i
    const dest=voice==='drive'?drive:voice==='bass'||voice==='kick'||voice==='timpani'||voice==='drum'?part.low:part.out[lane]
    function shape(source,gain,attack,hold,tail,last=source){
      // В экономном режиме каждый короткий удар затихает до следующей шестнадцатой.
      // Оставляем запас для stop и не укорачиваем саму мелодию.
      if(light&&action){
        if(voice==='crash')tail=.48
        else if(note.lead)tail=Math.min(tail,.12)
        else if(carry>=2&&time+attack+hold+tail>boundary){
          const span=boundary-time
          attack=Math.min(attack,span*.3)
          hold=Math.min(hold,span*.4)
          tail=Math.min(tail,span-attack-hold)
        }else if(front&&voice!=='pipe'||voice==='staccato'){
          const span=(voice==='hat'&&length<1.2?tick/2:tick)-.011-attack
          hold=Math.min(hold,span*.43)
          tail=Math.min(tail,span-hold)
        }
      }
      const env=ctx.createGain()
      env.gain.setValueAtTime(0,time)
      env.gain.linearRampToValueAtTime(gain,time+attack)
      env.gain.linearRampToValueAtTime(gain*.82,time+attack+hold)
      const end=time+attack+hold+tail
      env.gain.exponentialRampToValueAtTime(.00003,end)
      last.connect(env).connect(dest)
      source.onended=()=>{
        source.disconnect()
        if(last!==source)last.disconnect()
        env.disconnect()
        source.onended=null
      }
      part.future?.push({time,source,slot,before:until[slot],front:priority[slot]})
      until[slot]=end+.008
      priority[slot]=front?1:0
      source.start(time);source.stop(until[slot])
      return source
    }
    function hit(sample,gain,hold,tail){
      const source=ctx.createBufferSource()
      source.buffer=sample
      shape(source,gain,.001,hold,tail)
    }
    function pitched(name,freq,gain,attack,hold,tail){
      const osc=ctx.createOscillator()
      if(waves[name])osc.setPeriodicWave(waves[name])
      else osc.type='sine'
      osc.frequency.setValueAtTime(freq,time)
      if(name==='brass'||name==='stab'){
        const filter=ctx.createBiquadFilter()
        filter.type='lowpass';filter.Q.value=-2
        filter.frequency.setValueAtTime(action?1150:620,time)
        filter.frequency.exponentialRampToValueAtTime(action?4650:3150,time+attack)
        filter.frequency.exponentialRampToValueAtTime(action?1550:1360,time+attack+hold+(action ? .06:.09))
        osc.connect(filter)
        return shape(osc,gain,attack,hold,tail,filter)
      }
      return shape(osc,gain,attack,hold,tail)
    }
    function air(center,gain,span){
      const noise=ctx.createBufferSource()
      noise.buffer=buffer
      const filter=ctx.createBiquadFilter()
      filter.type='bandpass';filter.frequency.value=center;filter.Q.value=.82
      noise.connect(filter)
      shape(noise,gain,.004,.003,span,filter)
    }
    // Короткое дыхание и щипок уступают место основной партии в плотной фактуре.
    function texture(){
      if(light||action||free<7)return false
      do{slot--}while(until[slot]>time)
      return true
    }
    switch(voice){
      case 'drive':
        if(driveOut!==part.low){
          if(driveOut)cabinet.disconnect()
          cabinet.connect(part.low)
          driveOut=part.low
        }
        pitched(voice,f,level,.005,Math.min(.083,duration*.72),.056)
        break
      case 'brass':
        if(action)pitched('stab',f,level,.009,Math.max(.024,duration-.044),.082)
        else pitched(voice,f,level,.047,Math.max(0,duration-.065),.21)
        break
      case 'organ':pitched(voice,f,level*.78,action ? .014:.063,Math.max(0,duration-.074),action ? .096:.33);break
      case 'pizz':pitched(voice,f,level,.006,.02,action ? .119:Math.min(.5,duration+.17));break
      case 'staccato':pitched(voice,f,level,.011,Math.min(.062,duration*.38),.082);break
      case 'timpani':{
        let root=f
        while(root>110)root/=2
        while(root<55)root*=2
        const skin=pitched(voice,root*1.73,level,.006,.037,action ? .12:.46)
        skin.frequency.exponentialRampToValueAtTime(root,time+.071)
        break
      }
      case 'kick':hit(kick,level*1.46,.048,.095);break
      case 'snare':hit(snare,level*1.46,.026,.097);break
      case 'hat':hit(cymbal,level*2.31,.006,length>=1.2 ? .125:.057);break
      case 'crash':hit(cymbal,level*1.86,.064,.84);break
      case 'anvil':{
        const strike=ctx.createBufferSource()
        strike.buffer=metal
        shape(strike,level*1.42,.002,.025,.355)
        break
      }
      case 'horn':{
        const onset=Math.min(.09,duration*.38)
        pitched(voice,f,level*.8,onset,Math.max(0,duration-onset-.032),action ? .098:.32)
        break
      }
      case 'cello':pitched(voice,f,level*.73,action ? .027:.11,Math.max(0,duration-(action ? .07:.18)),action ? .089:.4);break
      case 'pipe':{
        const whistle=pitched(voice,f,level*.82,.027,Math.max(0,duration-.056),action ? .089:.21)
        whistle.detune.setValueAtTime(9,time)
        whistle.detune.linearRampToValueAtTime(0,time+.036)
        whistle.detune.linearRampToValueAtTime(-5,time+duration)
        if(texture())air(Math.min(3400,f*3.35),level*.21,.19)
        break
      }
      case 'bass':pitched('bass',f,level,.014,duration*.55,action ? .104:duration*.55+.12);break
      case 'flute':{
        const flute=pitched(voice,f,level*.84,.046,Math.max(0,duration-.07),action ? .09:.27)
        flute.detune.setValueAtTime(-7,time)
        flute.detune.linearRampToValueAtTime(0,time+.049)
        for(let i=0;duration>.33&&.14+i*.095<duration;i++){
          flute.detune.linearRampToValueAtTime(i%2?-4:4,time+.14+i*.095)
        }
        if(texture())air(f*3,level*.095,.23)
        break
      }
      case 'harp':case 'lute':case 'keys':{
        const sharp=voice==='keys'
        pitched(voice,f,level,.009,Math.min(.072,duration*.15),action ? .126:duration*(sharp?1:1.28)+(sharp ? .28:.57))
        if(texture())pitched('pick',f*1.001,level*(sharp ? .31:voice==='lute' ? .185:.103),.006,.002,sharp ? .26:.15)
        break
      }
      case 'bell':
        pitched(voice,f,level*.77,.016,.045,action ? .18:1.46)
        if(texture())pitched('sine',f*2.013,level*.15,.009,0,.88)
        break
      case 'choir':case 'pad':
        pitched(voice,f,level*.89,action ? .055:.19,duration*.66,action ? .168:.63)
        break
      case 'drum':{
        const hz0=Math.min(105,Math.max(62,f/4))
        const body=pitched('sine',hz0*2.1,level,.005,.03,.38)
        body.frequency.exponentialRampToValueAtTime(hz0,time+.077)
        if(texture())air(670,level*.27,.096)
        break
      }
      case 'wood':
        pitched('sine',f*1.73,level,.003,.008,.09)
        if(texture())air(1680,level*.38,.08)
        break
      case 'brush':air(3500,level,.19);break
    }
  }
  return {inputs,bass,play,setLight,acoustic,release,cancelFuture,bossStart}
}

// Небольшой запас запланированных нот защищает ритм от задержек отрисовки.
// В фоне не копим старые ноты. При возвращении продолжаем со следующей доли.
export function createMusic(ctx,output,eco=false,mobile=false){
  // Общая шина для баса, мелодии и отражения. Ползунок громкости остаётся независимым.
  const dip=ctx.createGain()
  dip.connect(output)
  const synth=bank(ctx,dip)
  synth.setLight(eco,mobile)
  const offline=typeof ctx.startRendering==='function'
  const page=globalThis.document
  let current=null,timer=null
  let quietUntil=0,duckUntil=0

  function duck(durationMs,silenceMs=0){
    if(!current)return
    const now=ctx.currentTime,g=dip.gain
    // Соседние акценты продлевают приглушение, не суммируя его глубину.
    quietUntil=Math.max(quietUntil,now+silenceMs/1000)
    duckUntil=Math.max(duckUntil,now+durationMs/1000)
    g.cancelScheduledValues(now)
    if(quietUntil>now)g.setValueAtTime(0,now)
    g.setTargetAtTime(.53,quietUntil,.016)
    g.setTargetAtTime(1,duckUntil,.085)
  }

  function clear(){
    if(timer!==null)clearTimeout(timer)
    timer=null
  }
  function phrase(part,score,bar,start){
    part.transition=score.second&&(mobile||!!part.score)
    part.score=score
    part.start=start
    part.bar=bar
    part.tick=15/score.bpm
    part.events=arrangeBar(score,bar)
    part.index=0
    part.pending=null
  }
  function pump(){
    clear()
    if(!current||(!offline&&(page?.hidden||ctx.state!=='running')))return
    const t=ctx.currentTime,part=current
    const limit=offline?ctx.length/ctx.sampleRate:t+(mobile ? .92:.42)
    if(part.future)part.future=part.future.filter(n=>n.time>t)
    else if(mobile&&!offline)part.future=[]
    const next=()=>part.start+part.events[part.index].step*part.tick
    if(next()<t-.035){
      const offset=t+.016-next()
      part.start+=offset
      if(part.pending)part.pending.when+=offset
    }
    while(Math.min(next(),part.pending?.when??Infinity)<limit){
      if(part.pending&&part.pending.when<=next()+1e-6){
        const {when,score}=part.pending
        phrase(part,score,score.second?0:-1,when)
        continue
      }
      const onset=next()
      synth.play(part,part.events[part.index++],Math.max(t,onset),part.tick)
      if(part.index===part.events.length){
        part.start+=part.tick*part.score.beats
        part.events=arrangeBar(part.score,++part.bar)
        part.index=0
      }
    }
    // При переходе на широкий экран прежние ноты уже назначены за новым окном.
    part.until=Math.max(part.until,limit)
    if(!offline)timer=setTimeout(pump,mobile?400:180)
  }
  function setLight(enabled,compact=mobile){
    synth.setLight(enabled,compact)
    if(mobile!==compact){
      mobile=compact
      pump()
    }
  }
  function fadeOut(seconds){
    if(!current)return
    const t=ctx.currentTime,outputs=[...current.out,current.low]
    synth.cancelFuture(current,t)
    for(const out of outputs){
      out.gain.cancelScheduledValues(t)
      out.gain.setTargetAtTime(0,t,seconds/5)
    }
    if(!offline)setTimeout(()=>{
      synth.release(outputs.at(-1))
      outputs.forEach(out=>out.disconnect())
    },(seconds+.12)*1000)
    current=null
  }
  function watch(active){
    if(offline)return
    const method=active?'addEventListener':'removeEventListener'
    page?.[method]('visibilitychange',pump)
    ctx[method]('statechange',pump)
  }
  function set(scene){
    const score=scoreFor(scene)
    if((current?.pending?.score||current?.score)?.key===score.key)return
    let start=ctx.currentTime+.018
    const prev=current?.score
    // За границей уже назначенных нот меняем только партитуру. Хвосты остаются на тех же шинах.
    if(!offline&&score.boss&&prev?.theme===score.theme&&prev.motif===score.motif&&
      !score.intro&&(prev.intro||score.second&&!prev.second)){
      const steps=prev.intro?[0,prev.beats/2]:accents[prev.beats]
      const position=(Math.max(start,current.until)-current.start)/current.tick
      const bar=Math.floor(position/prev.beats)*prev.beats
      const beat=steps.find(s=>bar+s>=position)??prev.beats
      current.pending={score,when:current.start+(bar+beat)*current.tick}
      pump()
      return
    }
    if(current)fadeOut(1.37)
    else watch(true)
    if(mobile&&score.boss&&prev)start=synth.bossStart(start,score.second)
    synth.acoustic(score.space)
    function channel(dest){
      const out=ctx.createGain()
      out.gain.setValueAtTime(0,ctx.currentTime)
      out.gain.setTargetAtTime(1,start,.185)
      out.connect(dest)
      return out
    }
    current={out:synth.inputs.map(channel),low:channel(synth.bass),until:start}
    phrase(current,score,score.boss&&!score.intro&&!score.second?-2:score.elite?-1:0,start)
    pump()
  }
  function stop(){
    clear()
    fadeOut(.35)
    watch(false)
  }
  return {set,stop,duck,setLight}
}
