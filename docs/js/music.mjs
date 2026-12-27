import {biomeFoes} from './biome-foes.mjs'
// Шпиль Таверны · авторская партитура HSRegina. Время в шестнадцатых долях.
// Ступени в мелодиях относительны к корню текущего аккорда. Ноль — первая ступень.
const modes = {
  major: [0,2,4,5,7,9,11], minor: [0,2,3,5,7,8,10],
  dorian: [0,2,3,5,7,9,10], mix: [0,2,4,5,7,9,10],
  phrygian: [0,1,3,5,7,8,10], lydian: [0,2,4,6,7,9,11]
}
const themes = {
  // Прилив. На карте выдерживаем 6/8, в бою шестая доля предвосхищает удар волны.
  harbor:{
    root:62,mode:'dorian',bpm:77,beats:12,lead:'flute',reply:'harp',
    chords:[0,0,-2,-3,2,4,3,-2],bass:[0,6],arp:[0,3,5,7,9],
    call:[[0,2],[4,4],[5,7],[8,6],[9,4]],answer:[[1,0],[3,2],[6,1],[9,0]]
  },
  undertow:{
    root:59,mode:'dorian',bpm:103,beats:12,lead:'lute',reply:'flute',
    chords:[0,2,3,-2,3,4,-1,-2],bass:[0,3,6,9],arp:[0,2,4,5,8,10],
    call:[[0,2],[1,4],[3,7],[5,6],[6,4],[10,0]],answer:[[0,0],[2,4],[3,2],[5,4],[9,1],[10,0]]
  },
  tideQueen:{
    root:63,mode:'minor',bpm:115,beats:12,lead:'harp',reply:'flute',
    chords:[0,3,4,0,-1,2,-2,1],bass:[0,3,6,10],arp:[0,1,3,4,6,9,10],
    call:[[0,7],[3,6],[4,4],[6,2],[9,3],[10,4]],answer:[[1,7],[2,4],[3,6],[5,5],[6,4],[8,2],[11,1]]
  },
  leviathan:{
    root:57,mode:'phrygian',bpm:99,beats:16,lead:'keys',reply:'lute',
    chords:[0,-2,1,0,3,-3,-1,-2],bass:[0,3,8,11,14],arp:[0,1,3,5,8,11,14],
    call:[[0,0],[3,0],[6,1],[8,4],[10,5],[13,1]],answer:[[1,0],[3,1],[4,3],[8,7],[11,4],[14,2]]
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
    root:60,mode:'minor',bpm:104,beats:12,lead:'bell',reply:'keys',
    chords:[0,2,4,2,1,-1,-3,1],bass:[0,4,8],arp:[0,2,4,7,8,9,11],
    call:[[0,7],[2,3],[4,4],[6,5],[7,2],[9,3]],answer:[[0,7],[3,5],[4,1],[6,4],[8,3],[10,1]]
  },
  orchidHunter:{
    root:63,mode:'dorian',bpm:126,beats:14,lead:'flute',reply:'lute',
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
    root:59,mode:'mix',bpm:120,beats:14,lead:'keys',reply:'bell',
    chords:[0,3,-3,-2,1,0,3,4],bass:[0,3,6,9,12],arp:[0,3,5,7,8,10,12],
    call:[[0,0],[3,4],[6,2],[8,7],[9,4],[12,0]],answer:[[0,2],[1,3],[4,4],[6,2],[8,4],[10,3],[12,2]]
  },
  emberPhoenix:{
    root:62,mode:'lydian',bpm:124,beats:16,lead:'harp',reply:'bell',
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
    root:58,mode:'phrygian',bpm:108,beats:16,lead:'keys',reply:'harp',
    chords:[0,-2,1,-2,2,4,0,-1],bass:[0,4,6,10,12],arp:[0,4,5,7,10,12,13,15],
    call:[[0,4],[4,3],[5,1],[8,7],[10,6],[12,5]],answer:[[0,1],[2,4],[5,0],[7,2],[10,4],[12,0],[13,1]]
  },
  lastReader:{
    root:61,mode:'dorian',bpm:102,beats:14,lead:'flute',reply:'bell',
    chords:[0,-2,4,2,3,-3,1,-2],bass:[0,5,7,12],arp:[0,2,4,7,8,9,11,13],
    call:[[0,7],[1,5],[5,3],[8,4],[10,5],[12,3]],answer:[[0,5],[3,6],[4,2],[7,7],[9,5],[10,2],[12,0]]
  },

  // Шаги у входа в погреб. Пара тяжёлых акцентов, затем лёгкий перебор.
  cooper:{
    root:60,mode:'mix',bpm:110,beats:12,lead:'lute',reply:'keys',
    chords:[0,-2,-1,2,-3,1,3,0],bass:[0,3,6,8],arp:[0,2,3,6,7,10],
    call:[[0,0],[1,2],[3,4],[5,4],[6,3],[9,0]],
    answer:[[0,4],[2,2],[3,0],[6,7],[7,4],[10,2]]
  },
  ledger:{
    root:63,mode:'minor',bpm:105,beats:16,lead:'keys',reply:'bell',
    chords:[0,4,0,-1,2,-2,3,4],bass:[0,4,7,10,12],arp:[0,2,4,7,8,11,14],
    call:[[0,4],[2,1],[3,2],[6,4],[7,6],[9,5],[12,3]],
    answer:[[1,0],[2,4],[4,2],[7,4],[8,3],[10,0],[13,1]]
  },
  // Две нити в неравных долях. Челнок обходит тяжёлую долю баса.
  loom:{
    root:59,mode:'lydian',bpm:112,beats:14,lead:'harp',reply:'keys',
    chords:[0,1,-2,4,1,0,2,-2],bass:[0,4,8,11],arp:[0,3,4,7,8,10,12],
    call:[[1,0],[2,4],[5,7],[6,3],[8,5],[10,6],[12,2]],
    answer:[[0,7],[3,4],[4,3],[6,5],[9,2],[11,4],[12,0]]
  },
  crucible:{
    root:58,mode:'phrygian',bpm:125,beats:16,lead:'keys',reply:'lute',
    chords:[0,0,4,1,3,-2,-1,1],bass:[0,3,6,8,13],arp:[1,3,6,7,9,12,15],
    call:[[0,0],[3,2],[6,5],[8,4],[10,1],[13,0]],
    answer:[[0,0],[2,1],[5,4],[6,3],[9,0],[10,2],[13,4]]
  },
  falconer:{
    root:62,mode:'dorian',bpm:119,beats:12,lead:'flute',reply:'harp',
    chords:[0,-3,2,-1,0,3,1,4],bass:[0,5,6,10],arp:[0,2,4,6,9,10],
    call:[[0,7],[1,6],[3,7],[5,4],[6,5],[8,2],[10,0]],
    answer:[[0,0],[1,4],[3,6],[4,5],[6,3],[9,4]]
  },
  glassQueen:{
    root:61,mode:'minor',bpm:98,beats:16,lead:'bell',reply:'harp',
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
  // Качка в размере 6/8. На затакт лютни отвечает флейта.
  tide:{
    root:62,mode:'mix',bpm:92,beats:12,lead:'lute',reply:'flute',
    chords:[0,3,-2,0,4,3,-1,0],bass:[0,6,9],arp:[0,2,4,6,7,10],
    call:[[0,2],[2,4],[3,5],[5,4],[6,0],[9,2],[10,1]],
    answer:[[0,4],[1,3],[3,1],[6,2],[7,4],[9,0]]
  },
  dealer:{
    root:63,mode:'dorian',bpm:111,beats:12,lead:'keys',reply:'lute',
    chords:[0,-1,2,-3,0,3,1,-1],bass:[0,5,8],arp:[0,3,5,6,9,11],
    call:[[0,4],[1,5],[3,2],[5,3],[6,4],[9,1]],
    answer:[[1,0],[3,2],[4,4],[7,3],[9,2],[10,4]]
  },
  smelter:{
    root:60,mode:'phrygian',bpm:120,beats:16,lead:'lute',reply:'keys',
    chords:[0,1,0,-2,-3,3,1,0],bass:[0,3,8,11,14],arp:[0,2,6,8,10,12,15],
    call:[[0,0],[3,1],[4,0],[7,4],[8,3],[11,2],[14,1]],
    answer:[[0,7],[2,4],[5,5],[7,3],[10,2],[14,4]]
  },
  bellringer:{
    root:64,mode:'minor',bpm:101,beats:16,lead:'bell',reply:'flute',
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
    root:61,mode:'dorian',bpm:123,beats:12,lead:'flute',reply:'harp',
    chords:[0,3,-2,1,-1,2,-3,0],bass:[0,5,8],arp:[0,2,4,5,8,9,10],
    call:[[0,4],[2,5],[3,4],[5,7],[7,4],[8,2],[10,3]],answer:[[0,5],[1,4],[4,2],[6,0],[8,2],[10,1]]
  },
  corsair: {
    root:58,mode:'mix',bpm:114,beats:12,lead:'lute',reply:'flute',
    chords:[0,-3,0,2,3,-1,-3,0],bass:[0,4,6,10],arp:[0,3,5,7,9,11],
    call:[[0,0],[3,4],[4,7],[6,6],[9,4],[10,3]],answer:[[0,2],[2,1],[4,0],[6,4],[8,0],[10,2]]
  },
  conductor: {
    root:59,mode:'phrygian',bpm:125,beats:16,lead:'keys',reply:'bell',
    chords:[0,1,3,0,-3,1,-1,0],bass:[0,3,7,10,14],arp:[0,3,5,7,9,11,14],
    call:[[0,2],[3,3],[6,2],[7,0],[10,4],[13,5],[14,4]],answer:[[0,7],[3,4],[5,2],[8,1],[11,0],[14,2]]
  },
  midnight: {
    root:60,mode:'minor',bpm:118,beats:14,lead:'bell',reply:'keys',
    chords:[0,-2,3,-3,-1,0,2,-3],bass:[0,6,10],arp:[0,2,4,6,10,12],
    call:[[0,7],[4,4],[6,5],[9,3],[10,2],[12,1]],answer:[[0,0],[3,4],[6,2],[8,1],[10,0],[13,4]]
  },
  oracle: {
    root:63,mode:'lydian',bpm:105,beats:16,lead:'harp',reply:'flute',
    chords:[0,1,-2,2,-3,0,-1,1],bass:[0,4,10,12],arp:[0,2,5,7,10,12,14],
    call:[[0,0],[2,3],[5,4],[6,7],[10,4],[12,2],[14,3]],answer:[[0,7],[4,5],[6,4],[8,2],[11,3],[14,0]]
  },
  winterStag: {
    root:57,mode:'dorian',bpm:120,beats:16,lead:'flute',reply:'lute',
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
    chords:[0,-3,2,-1,0,3,-1,0], bass:[0], arp:[2,4,7,10],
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
    root:59, mode:'dorian', bpm:78, beats:14, lead:'bell', reply:'flute',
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
    root:59, mode:'dorian', bpm:120, beats:12, lead:'lute', reply:'flute',
    chords:[0,-1,3,0,-3,2,-1,0], bass:[0,4,6,9], arp:[0,2,4,6,8,10],
    call:[[0,4],[1,5],[2,4],[4,0],[6,2],[8,4],[9,7],[11,6]],
    answer:[[0,4],[3,0],[4,2],[6,4],[8,2],[10,0]]
  },
  baron: {
    root:60, mode:'phrygian', bpm:126, beats:16, lead:'keys', reply:'bell',
    chords:[0,1,0,-2,3,1,-1,0], bass:[0,3,6,8,11,14], arp:[0,3,6,8,10,11,14],
    call:[[0,0],[1,1],[3,0],[6,4],[8,7],[11,4],[14,2]],
    answer:[[0,0],[3,2],[5,1],[6,0],[8,4],[10,3],[11,2],[14,0]]
  },
  lich: {
    root:62, mode:'minor', bpm:113, beats:16, lead:'flute', reply:'keys',
    chords:[0,2,-2,3,-3,-1,-2,0], bass:[0,4,8,10,14], arp:[0,2,5,6,8,10,12,14],
    call:[[0,7],[4,5],[6,4],[8,2],[11,3],[12,4]],
    answer:[[0,5],[3,4],[4,2],[7,3],[8,4],[11,1],[12,0]]
  },
  archon: {
    root:60, mode:'minor', bpm:129, beats:14, lead:'bell', reply:'keys',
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
  dragon:['frost',-2,0,'keys'], yeti:['folk',-5,-3,'lute']
}
const bosses = ['keeperVoid','baron','lich','archon','queenBee','corsair','conductor','midnight','oracle','winterStag','dealer','smelter','bellringer','cooper','ledger','loom','crucible','falconer','glassQueen',...biomeFoes.filter(e=>e.type==='boss').map(e=>e.id)]
const maps = ['cellar','forge','snow','vault']
const battleThemes={harbor:'undertow',greenhouse:'pollen',hearth:'bellows',library:'paperStorm'}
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

// Генератор не трогает игровой RNG. Карта, лавка и меню сохраняют фразу при перерисовке.
export function scoreFor({place='home',act=1,hero='',biome='',enemy='',type='fight',phase=1,seed=''}={}){
  const fight=place==='battle', shop=place==='shop', map=place==='map'
  const boss=fight&&(bosses.includes(enemy)||type==='boss'), elite=fight&&type==='elite'
  const second=boss&&phase===2
  const family=cast[enemy]||['folk',0,0,'lute']
  const mapTheme=biome==='citadel'?'snow':biome==='cellar'||biome==='forge'||battleThemes[biome]?biome:maps[act-1]||maps[0]
  const theme=boss?(bosses.includes(enemy)?enemy:bosses[act-1]||bosses[0]):
    fight?family[0]:map?mapTheme:shop?'tavern':
    hero==='dragon'?'roost':hero==='pirate'?'tide':hero==='pack'?'trail':hero==='mech'?'workshop':'tavern'
  const key=fight?[theme,act,enemy,type,second?2:1,seed].join('/'):shop?'shop':theme
  const motif=hash(fight?[enemy,act,seed].join('/'):theme)
  const score={...themes[theme],theme,key,shop,fight,elite,boss,second,motif}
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
  if(shop){score.bpm+=5;score.lead='harp';score.reply='lute'}
  if(fight&&!boss){
    const shift=motif%5-2
    score.root+=family[1]+shift
    score.bpm+=family[2]+((motif>>>4)%7-3)+(act-1)*3+(elite?15:0)
    score.lead=family[3]
    if(score.reply===score.lead)score.reply=theme==='folk'?'lute':'bell'
    // В другом бою меняются лад, расположение аккордов и синкопы баса.
    if(theme==='folk'&&act===3)score.mode='dorian'
    else if((motif>>>7)&1)score.mode=theme==='folk'?'major':theme==='frost'?'phrygian':'minor'
    const chords=score.chords.slice()
    if((motif>>>8)&1)chords[1]=theme==='folk'?-2:chords[5]
    if((motif>>>9)&1)[chords[2],chords[6]]=[chords[6],chords[2]]
    if((motif>>>10)&1)chords[4]=chords[2]
    score.chords=chords.map(n=>score.mode==='major'&&n===-1?-3:n)
    const offbeat=1+((motif>>>11)%(score.bass.length-1))
    score.bass=score.bass.map((s,i)=>i===offbeat?s+((motif>>>15)&1?1:-1):s)
    if((motif>>>16)&1)[score.call,score.answer]=[score.answer,score.call]
  }
  if(hero==='pack'){
    score.pack=true
    // Сохраняем гармонию и мелодии боссов. Фразы стаи вплетаются в паузы.
    if(theme!=='trail'){
      score.key+='/pack'
      if(!boss)score.reply='pipe'
    }
  }
  if(hero==='dragon'&&!shop){
    score.roost=true
    if(map||fight)score.key+='/dragon'
    if(!boss&&theme!=='roost')score.reply='horn'
  }
  if(second)score.bpm+=17
  return score
}

function pitch(score,degree){
  return score.root+modes[score.mode][mod(degree,7)]+Math.floor(degree/7)*12
}
const at=(values,n)=>values[mod(n,values.length)]
const notes = (pattern,i,length)=>(pattern[i+1]??length)-pattern[i]

export function arrangeBar(score,bar){
  const {beats,theme,elite,boss,second,fight,shop,motif,pack}=score
  const force=elite||boss, cold=['frost','lich','archon','bellringer','glassQueen','falconer'].includes(theme)
  const clock=['forge','machine','baron','smelter','loom','crucible','hearth','bellows','goldSmith'].includes(theme)
  const soft=!fight&&!clock
  const harmonic=at(score.chords,bar), end=bar%8===7, middle=bar%8===3
  const section=Math.floor(bar/8)%4, variation=section%2===1
  const solo=section===2&&!second
  const swap=(bar%4===2||middle||variation&&bar%4===1)
  const lead=swap?score.reply:score.lead
  const events=[]
  const add=(voice,step,degree,length,level,pan=0)=>{
    let note=pitch(score,harmonic+degree)
    if(!fight){
      const floor=voice==='bass'?41:voice==='horn'||voice==='cello'?52:49
      while(note<floor)note+=12
      if(voice==='horn'||voice==='cello')level*=.65
    }
    events.push({voice,step,note,length,level,pan})
  }

  // Длинная гармоническая опора с близким расположением голосов.
  const pad=cold||theme==='vault'||second?'choir':'pad'
  for(const [i,tone] of [0,2,4].entries()){
    const octave=harmonic+tone>2?-7:0
    add(pad,i*.055,tone+octave,beats+.3,(force ? .043:.036)*(i===1 ? .82:1)*(pack ? .74:1),[-.36,.1,.38][i])
  }
  if(score.roost){
    // Акт и босс сохраняют свою гармонию. Рог на фоне низких струн отвечает на главную тему.
    const half=beats/2
    add('cello',0,-7,half-.1,.059,-.25)
    add('cello',half,bar%2?-3:-5,half-.25,.048,.22)
    if(bar%4===0){
      add('horn',half-1,-7,1.35,.052,-.31)
      add('horn',half+1,-3,half-1.3,.065,-.25)
    }else if(bar%4===2){
      add('bell',1,7,1.4,.046,.34)
      add('bell',3,4,2.1,.04,.31)
    }
  }
  if(score.sea&&bar%2===0){
    add('lute',beats/2,4,1.2,.056,-.3)
    add('lute',beats/2+2,2,1,.045,-.1)
    add('flute',beats-2,7,1.8,.046,.38)
  }
  if(pack){
    // Виолончели поддерживают бас квинтой. Флейта подаёт условный сигнал
    // издалека, в следующем такте ему отвечает рог в среднем регистре.
    const pulse=beats/2
    add('cello',0,-7,pulse-.2,fight ? .066:.056,-.28)
    add('cello',pulse,end?-7:-3,pulse-.4,.047,.18)
    if(bar%4===0){
      for(const s of [pulse,pulse+2])add('pipe',s,11,1.3,theme==='trail' ? .062:.042,.43)
    }else if(bar%4===1&&theme!=='trail'){
      add('horn',0,-7,3.8,.069,-.39)
      add('horn',4,-3,pulse-.4,.056,-.26)
    }
  }
  if(second||cold&&bar%4===0)add('choir',0,7,beats-.5,.023,.24)
  const bass=score.bass
  const walk=(motif>>>18)%3
  bass.forEach((s,i)=>{
    const tone=i===0?0:at([[0,4,0,7],[0,0,4,0],[0,7,4,0]][walk],i+bar%2)
    const span=notes(bass,i,beats)
    const octave=pitch(score,harmonic+tone-14)<31?-7:-14
    add('bass',s,tone+octave,span*(clock ? .68:.88),(i===0 ? .146:.108)*(soft ? .77:1))
  })
  if(second)add('bass',beats-1,-7,.9,.09)
  const figure=variation?[0,4,7,2,4,7,4,2]:[0,2,4,7,4,2,7,4]
  const pluck=clock||cold?'keys':theme==='folk'||shop?'lute':'harp'
  score.arp.forEach((s,i)=>{
    if(solo&&i%2)return
    const degree=at(figure,i+(fight?motif%3:0))+(soft?0:-7)
    add(pluck,s+(i%2&&!clock ? .14:0),degree,Math.min(3.2,notes(score.arp,i,beats)+.4),
      (force ? .061:soft ? .037:.051)*(i===0?1:.8),i%2 ? .28:-.24)
  })

  // Музыкальный вопрос, ответ и пауза перед новой фразой.
  const line=bar%2?score.answer:score.call
  const melody=(!end&&!middle)?line:line.slice(0,-2).concat([[beats-4,end?0:4]])
    .filter(([s],i,a)=>!a[i+1]||s<a[i+1][0])
  melody.forEach(([s,d],i)=>{
    if(solo&&i===0)return
    let degree=d
    if(variation&&i===1)degree=d===0?2:4
    if(variation&&i===2&&d===4)degree=7
    if(fight&&!boss&&i===2&&((motif>>>21)&1))degree=d>=4?2:4
    const length=(melody[i+1]?.[0]??beats)-s
    const intensity=(i===0||s===beats/2?1:.89)*(force?1.06:1)
    if(lead==='horn'&&fight)degree-=7
    add(lead,s,degree,length*(end ? .83:.94),.123*intensity*(pack ? .92:1),-.06)
    if(second&&i%2===0)add('lute',s+.03,degree-7,1.5,.075,.19)
  })
  if(force||variation||theme==='snow'||theme==='vault'){
    const voices=second?[0,2,4,2]:[4,2]
    voices.forEach((d,i)=>{
      const s=Math.floor(i*beats/voices.length)+(second?1:2)
      const instrument=second?'flute':cold||theme==='snow'?'harp':'bell'
      add(instrument,s,d+(second?0:7),second?2.5:3.4,force ? .047:.031,.38)
    })
  }
  // Низкий рамочный барабан, деревянные щелчки и тихая щётка.
  if(fight||shop||clock){
    const beatsLow=clock?[0,6,10]:beats===12?[0,6]:beats===14?[0,6,10]:[0,8]
    beatsLow.forEach((s,i)=>{
      if(solo&&i>0)return
      add('drum',s,0,2,(fight ? .13:.056)*(i ? .72:1))
    })
    for(let s=2;s<beats;s+=force?2:4){
      add(clock?'wood':'brush',s,0,.7,(fight ? .045:.023)*(s%4===0 ? .72:1),s%4 ? .26:-.26)
    }
    if(fight)add('wood',beats===12?3:4,0,1,.047,.15)
    if(second||force&&end){
      for(const s of [beats-3,beats-2,beats-1])add('drum',s,4,.9,.069,-.12)
    }
  }else if(theme==='cellar'||theme==='vault'||theme==='trail'){
    add('drum',0,0,2,.049)
    if(bar%2===1)add('brush',beats-2,0,1,.022,.28)
  }
  return events.sort((a,b)=>a.step-b.step)
}

// Гармоники от основной частоты вверх. Высокие обертоны щипка затухают раньше деки.
const harmonics={
  horn:[1,.32,.12,.038,.016],cello:[1,.43,.14,.053,.021,.009],
  pipe:[1,.065,.114,.019,.013],
  lute:[1,.34,.21,.115,.045,.02], harp:[1,.21,.09,.04,.021],
  pick:[.05,.35,.23,.47,.19,.1,.036], keys:[1,.46,.24,.14,.12,.08,.026],
  bass:[1,.16,.042], flute:[1,.125,.047,.013], bell:[1,.071,.036],
  choir:[1,.24,.19,.16,.053,.025], pad:[1,.22,.07,.032]
}
const hz=midi=>440*Math.pow(2,(midi-69)/12)
function bank(ctx,output,light){
  const waves={}
  for(const [name,partials] of Object.entries(harmonics)){
    waves[name]=ctx.createPeriodicWave(new Float32Array(partials.length+1),new Float32Array([0,...partials]))
  }
  let x=0x5d63bfa2
  const white=()=>{
    x^=x<<13;x^=x>>>17;x^=x<<5
    return (x>>>0)/2147483648-1
  }
  const buffer=ctx.createBuffer(1,Math.floor(.4*ctx.sampleRate),ctx.sampleRate)
  const data=buffer.getChannelData(0)
  for(let n=0;n<data.length;n++)data[n]=white()
  const tone=ctx.createBiquadFilter()
  tone.type='lowpass'
  tone.frequency.value=4900
  tone.Q.value=-2
  const clean=ctx.createBiquadFilter()
  clean.type='highpass';clean.frequency.value=130
  clean.Q.value=-3
  const bass=ctx.createBiquadFilter()
  bass.type='highpass';bass.frequency.value=62;bass.Q.value=-3
  const dry=ctx.createGain()
  dry.gain.value=.74
  clean.connect(tone)
  bass.connect(tone)
  tone.connect(dry).connect(output)
  // Одно короткое отражение без петли. Низкие частоты остаются в сухом канале.
  let room,damp,reflection
  function setLight(enabled){
    light=enabled
    if(light&&room){
      clean.disconnect(room)
      room.disconnect();damp.disconnect();reflection.disconnect()
      room=damp=reflection=null
    }else if(!light&&!room){
      room=ctx.createDelay(.3)
      room.delayTime.value=.163
      damp=ctx.createBiquadFilter()
      damp.type='lowpass';damp.frequency.value=2350;damp.Q.value=-3
      reflection=ctx.createGain()
      reflection.gain.value=.105
      clean.connect(room).connect(damp).connect(reflection).connect(output)
    }
  }
  setLight(light)

  // У каждой ноты есть собственная огибающая. Осцилляторы завершаются на аудиопотоке.
  function play(out,note,time,tick){
    const {voice,note:midi,pan,level,length}=note
    const f=hz(midi),duration=length*tick
    let active=0,dest=out
    if(!light&&pan&&ctx.createStereoPanner){
      dest=ctx.createStereoPanner();dest.pan.value=pan;dest.connect(out)
    }
    function shape(source,gain,attack,hold,tail,last=source){
      const env=ctx.createGain()
      env.gain.setValueAtTime(0,time)
      env.gain.linearRampToValueAtTime(gain,time+attack)
      env.gain.linearRampToValueAtTime(gain*.82,time+attack+hold)
      const end=time+attack+hold+tail
      env.gain.exponentialRampToValueAtTime(.00003,end)
      last.connect(env).connect(dest)
      active++
      source.onended=()=>{
        source.disconnect()
        if(last!==source)last.disconnect()
        env.disconnect()
        if(--active===0&&dest!==out)dest.disconnect()
        source.onended=null
      }
      source.start(time);source.stop(end+.008)
      return source
    }
    function pitched(name,freq,gain,attack,hold,tail){
      const osc=ctx.createOscillator()
      if(waves[name])osc.setPeriodicWave(waves[name])
      else osc.type='sine'
      osc.frequency.setValueAtTime(freq,time)
      return shape(osc,gain,attack,hold,tail)
    }
    function air(center,gain,span){
      const noise=ctx.createBufferSource()
      noise.buffer=buffer
      const filter=ctx.createBiquadFilter()
      filter.type='bandpass';filter.frequency.value=center;filter.Q.value=.82
      noise.connect(filter)
      shape(noise,gain,.006,.003,span,filter)
    }

    switch(voice){
      case 'horn': {
        const onset=Math.min(.09,duration*.38)
        pitched(voice,f,level*.8,onset,Math.max(0,duration-onset-.032),.32)
        break
      }
      case 'cello': {
        pitched(voice,f,level*.73,.11,Math.max(0,duration-.18),.4)
        break
      }
      case 'pipe': {
        const whistle=pitched(voice,f,level*.82,.027,Math.max(0,duration-.056),.21)
        whistle.detune.setValueAtTime(9,time)
        whistle.detune.linearRampToValueAtTime(0,time+.036)
        whistle.detune.linearRampToValueAtTime(-5,time+duration)
        air(Math.min(3400,f*3.35),level*.21,.19)
        break
      }
      case 'bass':
        pitched('bass',f,level,.014,duration*.55,duration*.64+.18)
        break
      case 'flute': {
        const flute=pitched(voice,f,level*.84,.046,Math.max(0,duration-.07),.27)
        // Дыхание и неглубокое вибрато появляются только на протяжных нотах.
        flute.detune.setValueAtTime(-7,time)
        flute.detune.linearRampToValueAtTime(0,time+.049)
        for(let i=0;duration>.33&&.14+i*.095<duration;i++){
          flute.detune.linearRampToValueAtTime(i%2?-4:4,time+.14+i*.095)
        }
        air(f*3,level*.095,.23)
        break
      }
      case 'harp':case 'lute':case 'keys': {
        const sharp=voice==='keys'
        pitched(voice,f,level,.009,Math.min(.072,duration*.15),duration*(sharp?1:1.55)+(sharp ? .3:.72))
        pitched('pick',f*1.001,level*(sharp ? .31:voice==='lute' ? .185:.103),.006,.002,sharp ? .26:.15)
        break
      }
      case 'bell':
        pitched(voice,f,level*.77,.016,.045,1.66)
        pitched('sine',f*2.013,level*.15,.009,0,.98)
        pitched('sine',f*3.976,level*.046,.009,0,.47)
        break
      case 'choir':case 'pad':
        pitched(voice,f*.9975,level*.76,.23,duration*.66,.93)
        pitched(voice,f*1.0025,level*.63,.32,duration*.65,1.08)
        break
      case 'drum': {
        const hz0=Math.min(105,Math.max(62,f/4))
        const body=pitched('sine',hz0*2.1,level,.005,.03,.38)
        body.frequency.exponentialRampToValueAtTime(hz0,time+.077)
        air(670,level*.27,.096)
        break
      }
      case 'wood':
        pitched('sine',f*1.73,level,.003,.008,.09)
        pitched('sine',f*2.93,level*.19,.003,0,.07)
        air(1680,level*.38,.08)
        break
      case 'brush':
        air(3860,level,.19)
        break
    }
  }
  return {input:clean,bass,play,setLight}
}

// Небольшой запас запланированных нот защищает ритм от задержек отрисовки.
// В фоне не копим старые ноты. При возвращении продолжаем со следующей доли.
export function createMusic(ctx,output,light=false){
  // Общая шина для баса, мелодии и отражения. Ползунок громкости остаётся независимым.
  const dip=ctx.createGain()
  dip.connect(output)
  const synth=bank(ctx,dip,light)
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
    if(quietUntil>now)g.setTargetAtTime(0,now,.006)
    g.setTargetAtTime(.53,quietUntil,.016)
    g.setTargetAtTime(1,duckUntil,.085)
  }

  function clear(){
    if(timer!==null)clearTimeout(timer)
    timer=null
  }
  function pump(){
    clear()
    if(!current||(!offline&&(page?.hidden||ctx.state!=='running')))return
    const t=ctx.currentTime
    const limit=offline?ctx.length/ctx.sampleRate:t+1
    const part=current
    if(part.start+part.events[part.index].step*part.tick<t-.035){
      part.start=t+.016-part.events[part.index].step*part.tick
    }
    while(part.start+part.events[part.index].step*part.tick<limit){
      const note=part.events[part.index++]
      const onset=part.start+note.step*part.tick
      synth.play(note.voice==='bass'?part.low:part.out,note,Math.max(t,onset),part.tick)
      if(part.index===part.events.length){
        part.start+=part.tick*part.score.beats
        part.events=arrangeBar(part.score,++part.bar)
        part.index=0
      }
    }
    if(!offline)timer=setTimeout(pump,400)
  }
  function fadeOut(seconds){
    if(!current)return
    const t=ctx.currentTime
    for(const out of [current.out,current.low]){
    out.gain.cancelScheduledValues(t)
    out.gain.setTargetAtTime(0,t,seconds/5)
    setTimeout(()=>out.disconnect(),(seconds+.12)*1000)
    }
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
    if(current?.score.key===score.key)return
    const transition=current?.score.theme===score.theme&&score.boss
    const start=ctx.currentTime+.018
    if(current)fadeOut(transition ? .64:1.37)
    else watch(true)
    const out=ctx.createGain()
    out.gain.setValueAtTime(0,ctx.currentTime)
    out.gain.setTargetAtTime(1,start,transition ? .105:.185)
    const low=ctx.createGain()
    low.gain.setValueAtTime(0,ctx.currentTime)
    low.gain.setTargetAtTime(1,start,transition ? .105:.185)
    low.connect(synth.bass)
    out.connect(synth.input)
    current={score,out,low,start,tick:15/score.bpm,bar:0,index:0,events:arrangeBar(score,0)}
    pump()
  }
  function stop(){
    clear()
    fadeOut(.35)
    watch(false)
  }
  return {set,stop,duck,setLight:synth.setLight}
}
