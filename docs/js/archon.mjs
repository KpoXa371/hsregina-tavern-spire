// Порядок задаёт выбор Грани по отдельному потоку сида. У старых походов Грани нет.
export const facets={
 chaos:{
  name:'Грань Хаоса',
  rule:'После серии ударов Архонт бьёт в полную силу. Во второй фазе он подмешивает помехи и атакует чаще.'
 },
 mirror:{
  name:'Грань Зеркала',
  rule:'После удара Архонт восстановит щит. Сыграйте подряд Атаку и Навык в любом порядке, чтобы сорвать защиту.',
  seq:['a26x2','a54','a25x2','d1','b36','a26x2'],
  second:['a18x3','b38','a52','d1','a29x2','a27x2']
 },
 clock:{
  name:'Грань Часов',
  rule:'Залп каждый третий ход, во второй фазе — каждый второй. В ход залпа потратьте хотя бы 3 энергии, чтобы ослабить его.',
  seq:['a20x3','a29x2','q33x2','cblank','a52','q33x2'],
  second:['a20x3','q33x2','a54','q33x2','cscam','q33x2']
 },
 prisms:{
  name:'Грань Призм',
  rule:'В начале каждой фазы появляется Призма. Разбейте её, чтобы снять щит Архонта и получить 1 энергию в следующий ход.',
  seq:['a25x2','a17x3','a49','w1','cblank','a21x2'],
  second:['a24x2','cscam','a15x3','a47','a14x3']
 }
}
export const facetIds=Object.keys(facets)
export function facetFor(s){
 const id=s?.battle?.enemies?.[0]?.facet??s?.facet
 return Object.hasOwn(facets,id)?id:'chaos'
}

export const prismEnemy={
 id:'prism',name:'Призма Вероятности',act:4,type:'companion',flying:true,hp:36,seq:['k36'],
 desc:'Каждый ход даёт Архонту 36 Блока. При гибели снимает с него 1 Божественный щит и даёт вам 1 Запас.'
}
export function enemyCycle(e,def){
 const turns=e.id==='archon'&&facets[e.facet]
 return e.phase===2?turns?.second??def.second:turns?.seq??def.seq
}
export function clockTimer(e){
 const period=e.phase===2?2:3
 return period-e.step%period
}

export function archonRules({fx,dec,add,log,intentEffect}){
 // Спутник не меняет параметры босса. Индексы целей сохраняются до конца боя.
 function summon(s){
  const {id,hp,name}=prismEnemy
  s.battle.enemies.push({id,hp,maxHp:hp,block:0,phase:1,step:0,status:{},scale:1})
  if(s.battle.enemies[0].phase===2)log(s,'На стороне Архонта появилась '+name)
 }
 function death(s,e){
  const b=s.battle,boss=b.enemies[0]
  if(e.id==='prism'){
   if(boss.status.shield){dec(boss.status,'shield');fx('shield',0)}
   add(b.status,'nextEnergy',1)
   log(s,'Призма разбита · Запас +1')
  }else if(e.id==='archon'){
   for(const [i,ally] of b.enemies.entries())if(ally.id==='prism'&&ally.hp){
    ally.hp=0
    fx('death',i,0,ally.id)
   }
  }
 }
 function rhythm(b,type){
  if(b.mirrorBroken)return
  if(type==='attack'||type==='skill'){
   if(b.mirrorLast&&type!==b.mirrorLast)b.mirrorBroken=true
   b.mirrorLast=type
  }else delete b.mirrorLast
 }
 function describe(b,e,plan){
  if(e.facet==='mirror'){
   plan.mirrorBroken=!!b.mirrorBroken
   if(plan.type!=='attack')return
   if(b.mirrorBroken)plan.desc+=' Вы сорвали защиту Зеркала.'
   else if(!e.status.shield){
    plan.mirrorShield=1
    intentEffect(plan,'shield',1,'Щит +1')
    plan.desc+=' После атаки Архонт получит щит.'
   }
  }else if(e.facet==='clock'){
   plan.timer=clockTimer(e)
   if(plan.timer>1)plan.desc+=' Действий до залпа с учётом этого — '+plan.timer+'.'
   else{
    plan.disarmed=b.spent>=3
    plan.desc+=plan.disarmed?' Вы ослабили залп.':'Потратьте 3 энергии за ход, чтобы ослабить залп. Уже потрачено '+(b.spent||0)+'.'
   }
  }
 }
 return {summon,death,rhythm,describe}
}
