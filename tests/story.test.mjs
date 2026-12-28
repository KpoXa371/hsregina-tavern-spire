import {BIOMES,biomeKeys} from '../docs/js/biomes.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {HEROES,ENEMIES} from '../docs/js/content.mjs'
import {biomeBosses} from '../docs/js/biome-foes.mjs'
import {bossPools} from '../docs/js/foes.mjs'
import {allChapters,biomeAside,chapterTitle,followUp,bossChapter,script,fireside,invite,storyState,merchant,migrateStory,track,chooseStory,storyPerk,perkLabel,storyFrame,prizeAside} from '../docs/js/story.mjs'
import {createRun} from '../docs/js/engine.mjs'
import {manga} from '../docs/js/comic.mjs'
import {bossLore} from '../docs/js/lore.mjs'
import {facetIds} from '../docs/js/archon.mjs'

const cast=Object.keys(HEROES)
const tipWords={
 keeperVoid:/щит.+удар/iu,queenBee:/сбей щит.+вернёт щит/iu,
 corsair:/блоком.+украдёт/iu,dealer:/2 энергии.+6 блока/iu,
 baron:/20 блока.+Силу/u,conductor:/третий навык.+двух навыков/iu,
 midnight:/четвёртому.+блок.+заново/iu,smelter:/чередуй атаки и навыки.+пресс/iu,
 lich:/два щита.+серией/iu,oracle:/третьей атаки.+щит/iu,
 winterStag:/атаку.+18 блока/iu,bellringer:/атаку.+навык.+слабее/iu,
 cooper:/начинай ход с атаки.+сильнее/iu,ledger:/оставь 1 энергию.+урона/iu,
 loom:/первым сыграй навык.+сильнее/iu,crucible:/две карты.+ослабит удар/iu,
 falconer:/сыграй атаку.+сокол/iu,glassQueen:/третья и четвёртая.+хватит и двух/iu,
 tideQueen:/1 энергию.+Блоком/iu,leviathan:/залпа.+две атаки/iu,
 briarDuchess:/зелье на поясе.+удар/iu,orchidHunter:/атаку.+силу/iu,
 goldSmith:/начни ход навыком/iu,emberPhoenix:/воскреснет.+удар/iu,
 inkJudge:/карты ценой от 2.+блок/iu,lastReader:/чередуй атаки.+навыки/iu,
 archon:/четвёртая карта.+молния/iu
}

test('В 505 записях все реплики, ответы и итоги умещаются в два коротких предложения',()=>{
 assert.equal(cast.length,8)
 assert.equal(allChapters.length,505)
 const check=phrase=>{
  assert.equal(typeof phrase,'string')
  assert(phrase.trim()===phrase&&phrase.length>0&&phrase.length<=92,phrase)
  assert(phrase.split(/[!?.]+/u).filter(Boolean).length<=2,phrase)
 }
 for(const id of allChapters){
  const [key,hero]=id.split('-')
  for(const scene of script(key,hero)){
   scene.lines.forEach(line=>check(line.text))
   scene.outcomes.forEach(check)
   scene.options.forEach(check)
  }
 }
 for(const hero of cast)for(let part=1;part<=3;part++)for(const floor of [3,4,5])fireside(hero,part,floor).forEach(check)
})

test('У каждого из 27 боссов своя подсказка и восемь разных ответов героя до и после боя',()=>{
 const ids=[...bossPools.flat(),...Object.values(biomeBosses).flat()]
 assert.deepEqual(ids.sort(),Object.keys(tipWords).sort())
 const distinct=new Set()
 for(const id of ids){
  const {act}=ENEMIES[id]
  const before=bossChapter('before',act,id),after=bossChapter('after',act,id)
  assert(bossLore[id])
  for(const hero of cast){
   const pages=script(before,hero)
   const openings=[0,1].map(choice=>script(before,hero,choice)[0].lines[0].text)
   assert.notEqual(openings[0],openings[1])
   for(const text of openings)assert(text.length<=92&&text.split(/[!?.]+/u).filter(Boolean).length<=2,text)
   const tips=pages.filter(page=>page.tactic)
   assert.equal(tips.length,1,id)
   const [page]=tips
   assert.equal(page.boss,id)
   const hint=page.lines.find(line=>line.who==='mascot').text
   assert.match(hint,tipWords[id])
   const html=manga({v:page,who:hero,boss:id,key:before})
   assert.match(html,/comic-tip/)
   assert(html.includes(hint))
   for(const key of [before,after])for(const line of script(key,hero).flatMap(page=>page.lines)){
    if(line.who!=='hero')continue
    assert(!distinct.has(line.text),line.text)
    distinct.add(line.text)
   }
  }
 }
 assert.equal(distinct.size,27*cast.length*3)
})

test('Летопись сохраняет Грань, реплику Архонта и ответ героя для каждого выбора',()=>{
 for(const hero of cast)for(const choice of [0,1]){
  const greetings=new Set()
  const classic=script('before4',hero,choice)
  for(const facet of facetIds){
   const tale=storyState(),run=createRun({hero,seed:'chronicle'})
   run.act=4
   run.facet=facet
   run.storyChoices={enter4:choice}
   invite(tale,'before4',hero,run)
   const mark='before4-'+hero
   const route=JSON.parse(JSON.stringify(tale.routes[mark]))
   const slides=script('before4',hero,tale.openings[mark],route)
   assert(slides.every(v=>v.facet===facet))
   const [greeting,reply]=slides[0].lines
   assert(greeting.text.length<=92&&greeting.text.split(/[!?.]+/u).filter(Boolean).length<=2,greeting.text)
   assert.equal(reply.text,classic[0].lines[1].text)
   assert.match(slides[1].lines[0].text,tipWords.archon)
   greetings.add(greeting.text)
  }
  assert.equal(greetings.size,4)
 }
})

test('Вождь зовёт косяк и заключает особое пари с каждой Гранью Архонта',()=>{
 const first=script('enter1','murloc')[0]
 assert.match(first.lines[1].text,/Ракушку Вождя/)
 assert.match(manga({v:first,who:'murloc',key:'enter1'}),/comic-murloc/)
 assert.match(prizeAside({hero:'murloc',reward:{cards:[]},hp:60})[1],/Шмыг/)
 const bets=facetIds.map(facet=>script('before4','murloc',0,{facet})[2].lines[0].text)
 assert.equal(new Set(bets).size,4)
 assert(bets.every(text=>text.length<=92&&text.split(/[!?.]+/u).filter(Boolean).length<=2))
})

test('Капитан видит свои реликвии и реплики, старые записи доступны под прежними ключами',()=>{
 const intro=script('prologue','pirate')[3]
 const gifts=manga({v:intro,who:'pirate',key:'prologue',prologue:true})
 assert.equal(gifts.split('class="comic-gifts">')[1].split('</div>')[0].match(/<svg\b/g).length,cast.length)
 assert(script('enter1','pirate')[0].lines.some(line=>line.text.includes('Компас приливов')))
 assert.match(fireside('pirate',1)[1],/выиграла/)
 assert.match(fireside('pirate',2)[0],/жалела/)
 assert(script('before3','pirate').some(scene=>scene.lines.some(line=>line.who==='hero'&&/примерила/.test(line.text))))
 const state=storyState()
 state.seen=['prologue','enter1-pack','before1_corsair-pack','after1_corsair-pack','secret-pack']
 state.choices={'enter1-pack':1}
 const run={}
 invite(state,'enter1','pack',run)
 assert.equal(run.storyChoices.enter1,1)
 assert.equal(state.current,null)
 invite(state,'enter1','pirate',run)
 assert.equal(state.current.hero,'pirate')
 assert(state.seen.every(id=>allChapters.includes(id)))
 assert.match(merchant(state,{act:1,hero:'pirate'})[1],/Дублоны/)
})

test('Переход с седьмого этажа даёт личный выбор. Дневной забег и повтор не дают бонусов',()=>{
 for(const hero of cast)for(const act of [1,2,3])for(const mode of ['normal','daily'])for(const i of [0,1]){
  const story=storyState(),s=createRun({seed:'mid',hero,mode})
  const key='mid'+act
  s.act=act;s.floor=7
  const exit={act,bosses:0,phase:act===3?'reward':'accessory'}
  track(story,s,exit,{type:exit.phase})
  assert.equal(story.current.key,key)
  assert(story.seen.includes(key+'-'+hero))
  const slides=script(key,hero)
  assert.equal(slides.length,3)
  assert.deepEqual(slides.map(v=>v.options.length),[0,0,2])
  assert(!chooseStory(story,s,i))
  story.current.page=2
  const preview=storyPerk(s,key,i)
  const snap=structuredClone(s)
  assert.equal(chooseStory(story,s,i),true)
  const {storyChoices,...other}=s
  assert.equal(storyChoices[key],i)
  assert.equal(story.choices[key+'-'+hero],i)
  if(mode==='daily'){
   assert.deepEqual(other,snap)
   assert.equal(preview,null)
   assert.equal(perkLabel(s,key,i),'')
  }else{
   assert.notDeepEqual(other,snap)
   assert.equal(story.current.prize,perkLabel(snap,key,i))
   if(act===1&&i===0)assert.equal(s.gold,snap.gold+20)
   if(act===2&&i===1)assert.equal(s.maxHp,snap.maxHp+4)
   if(act===3&&i===1)assert.equal(s.gold,snap.gold+28)
   if(act===2&&i===0){
    assert.deepEqual(preview,{type:'potion',id:'fire'})
    assert.equal(s.potions.at(-1),preview.id)
   }
   if((act===1&&i===1)||(act===3&&i===0)){
    assert.deepEqual(preview,{type:'card',id:act===1?'read':'mantle'})
    assert.equal(s.deck.at(-1).id,preview.id)
   }
  }
  assert(!chooseStory(story,s,1-i))
  story.current=null
  const replay=structuredClone(snap)
  track(story,replay,exit,{type:exit.phase})
  assert.equal(story.current,null)
  assert.deepEqual(replay,{...snap,storyChoices:{[key]:i}})
 }
})

test('У каждого героя свой ответ в середине актов, старые ответы в финалах сохраняются',()=>{
 for(const act of [1,2,3])for(const i of [0,1]){
  assert.equal(new Set(cast.map(hero=>script('mid'+act,hero).at(-1).outcomes[i])).size,cast.length)
 }
 for(const key of ['ending','secret'])for(const reply of [null,0,1]){
  const state={current:{key,hero:'pack',page:2,reply}}
  migrateStory(migrateStory(state))
  assert.equal(state.current.page,reply==null?2:3)
  const pages=script(key,'pack')
  assert.equal(pages.length,4)
  assert.equal(pages[3].outcomes.length,2)
  assert.equal(state.current.reply,reply)
 }
 for(const act of [1,2,3])assert(merchant(storyState(),{act,hero:'dragon'})[1].length>20)
 assert.match(prizeAside({hero:'dragon',reward:{cards:[]},hp:60})[1],/гнездо/)
 assert.match(script('enter1','dragon')[0].lines[1].text,/Сердце Гнезда/)
})
test('Каждый из трёх привалов даёт новый разговор даже на этажах с равным остатком от деления',()=>{
 const map=[3,6,9,14].map(y=>({id:'f'+y,type:'rest',y}))
 for(const hero of cast)for(const act of [1,2,3]){
  const path=[]
  const visited=map.map(({id,y})=>{
   path.push(id)
   const lines=fireside(hero,act,y,{map,path})
   assert.deepEqual(lines,fireside(hero,act,y,structuredClone({map,path})))
   return lines[0]
  })
  assert.equal(new Set(visited.slice(0,3)).size,3)
  assert.notEqual(visited[2],visited[3])
 }
})

test('При полном поясе флакон заменяется заранее, а в Летописи остаётся исходный предмет',()=>{
 for(const [key,i,id,prize] of [
  ['mid2',0,'fire','+20 монет'],['enter3',1,'recovery','+4 к макс. здоровью'],['enter4',1,'mana','Карта «Газуем!»']
 ])for(const slots of [2,3,4]){
  const story=storyState(),s=createRun({seed:'full-belt',hero:'mech'})
  s.act=Number(key.at(-1))
  if(slots===2)s.ascension=11
  if(slots===4)s.relics.push('potionBag')
  s.potions=['mana','divine','purity','gild'].slice(0,slots)
  invite(story,key,s.hero,s)
  story.current.page=2
  const prior=structuredClone(s)
  const slide=script(key,s.hero)[2],frame=storyFrame(s,story.current,slide)
  assert.notEqual(frame.options[i],slide.options[i])
  assert.notEqual(frame.outcomes[i],slide.outcomes[i])
  assert.equal(frame.options[1-i],slide.options[1-i])
  assert.equal(perkLabel(s,key,i),prize+' · пояс полон')
  assert.notEqual(perkLabel(s,key,1-i),prize)
  assert.deepEqual(storyPerk(s,key,i),key==='enter4'?{type:'card',id:'sprint'}:null)
  assert.deepEqual(storyPerk(s,key,i,true),{type:'potion',id})
  assert.deepEqual(s,prior)
  assert(chooseStory(story,s,i))
  assert.equal(story.current.prize,prize+' · пояс полон')
  assert.deepEqual(storyFrame(s,structuredClone(story.current),slide),frame)
  assert.deepEqual(s.potions,prior.potions)
  assert.equal(s.gold-prior.gold,key==='mid2'?20:0)
  assert.equal(s.stats.goldEarned-prior.stats.goldEarned,s.gold-prior.gold)
  assert.equal(s.maxHp-prior.maxHp,key==='enter3'?4:0)
  assert.equal(s.hp-prior.hp,s.maxHp-prior.maxHp)
  assert.deepEqual(s.deck.slice(prior.deck.length),key==='enter4'?[{id:'sprint',gold:false}]:[])
  const saved=structuredClone(s)
  assert.deepEqual(storyPerk(s,key,i,true),{type:'potion',id})
  assert(!chooseStory(story,s,i))
  assert.deepEqual(s,saved)
 }
})

test('Зелье в последней свободной ячейке не заменяет реплику об удачной находке',()=>{
 for(const hero of cast)for(const [key,i] of [['mid2',0],['enter3',1],['enter4',1]]){
  const story=storyState(),s=createRun({seed:'belt',hero})
  s.act=Number(key.at(-1))
  s.potions=['mana','divine']
  invite(story,key,hero,s)
  story.current.page=2
  const slide=script(key,hero)[2]
  assert.equal(storyFrame(s,story.current,slide),slide)
  assert(chooseStory(story,s,i))
  assert.equal(s.potions.length,3)
  assert.equal(storyFrame(s,structuredClone(story.current),slide),slide)
 }
})

test('Упомянутые в диалогах суммы совпадают с выбором в походе',()=>{
 const s=createRun({seed:'tip',hero:'keeper'})
 for(const [key,hero,index,words,gold] of [
  ['enter1','keeper',0,'двадцать монет',20],['enter1','alchemist',0,'двадцать монет',20],
  ['enter1','pirate',0,'двадцать монет',20],['enter2','chrono',0,'тридцать монет',30],
  ['enter3','alchemist',0,'двадцать восемь монет',28],['enter3','dragon',0,'двадцать восемь монет',28],
  ['mid1','chrono',0,'двадцать звонких монет',20],['mid1','mech',0,'все двадцать',20],
  ['mid3','mech',1,'двадцать восемь',28],['mid3','murloc',1,'двадцать восемь монет',28],
  ['enter1','murloc',0,'двадцать монет',20],['enter2','murloc',0,'тридцать монет',30],
  ['enter3','murloc',0,'двадцать восемь монет',28],['mid1','murloc',0,'двадцать монет',20]
 ]){
  assert(script(key,hero).at(-1).outcomes[index].toLowerCase().includes(words))
  assert.equal(perkLabel(s,key,index),'+'+gold+' монет'+(key==='enter2'?' · +6 к макс. ХП':''))
 }
 assert(script('mid1','keeper').at(-1).lines.some(l=>l.text.includes('двадцать монет')))
})

test('Все 210 маршрутов ведут от кражи к нужному адресу, Короне и трём осколкам',()=>{
 const shops=new Set(),camps=new Set(),arrivals=[new Set(),new Set(),new Set()]
 let routes=0
 for(const a of biomeKeys)for(const b of biomeKeys)for(const c of biomeKeys){
  const biomes=[a,b,c]
  if(new Set(biomes).size<3)continue
  routes++
  for(const [index,biome] of biomes.entries()){
   const act=index+1,s={act,biomes}
   shops.add(biomeAside(s,'shop'));camps.add(biomeAside(s,'rest'))
   const intro=script('enter'+act,'mech',null,s)
   const mid=script('mid'+act,'mech',null,s)
   arrivals[index].add(intro[act===1?1:0].lines[0].text)
   assert.equal(intro[0].title,BIOMES[biome].name)
   assert.equal(chapterTitle('enter'+act,s),BIOMES[biome].name)
   if(act===2){
    assert.match(intro[1].lines[0].text,/исчезает/)
    assert(mid[0].lines[0].text.includes(BIOMES[c].name))
   }
   for(const {id} of Object.values(ENEMIES).filter(e=>e.type==='boss'&&e.biome===biome)){
    const before=script(bossChapter('before',act,id),'mech',0,s)
    const after=script(bossChapter('after',act,id),'mech',0,s)
    for(const page of [...intro,...mid,...before,...after]){
     assert.equal(page.part,act)
     assert.equal(page.art,biome)
     for(const {text} of page.lines)assert(text.length<=92&&text.split(/[!?.]+/u).filter(Boolean).length<=2,text)
    }
    const exit=after.at(-1).lines.map(l=>l.text).join(' ')
    if(act<3){
     assert(exit.includes(BIOMES[biomes[act]].name),exit)
     assert.doesNotMatch(exit,/Корона у нас/)
    }else assert.match(exit,/Корона у нас.+Архонт.+три осколка/u)
   }
  }
 }
 assert.equal(routes,210)
 for(const set of [...arrivals,shops,camps])assert.equal(set.size,7)
 assert.deepEqual(script('after1','mech',0,{}),script('after1','mech',0))
})

test('На XV Корону отдаёт только второй босс биома, Летопись сохраняет этот маршрут и выбор',()=>{
 for(const biome of biomeKeys){
  const ids=Object.values(ENEMIES).filter(e=>e.type==='boss'&&e.biome===biome).map(e=>e.id)
  assert(ids.length>=2)
  const tale=storyState(),s=createRun({seed:'double-story',hero:'mech',ascension:15})
  s.biomes=[...biomeKeys.filter(k=>k!==biome).slice(0,2),biome]
  s.act=3;s.stats.bosses=2;s.storyChoices={enter3:1,enter2:0,enter1:0}
  for(const [i,id] of ids.slice(0,2).entries()){
   s.floor=15+i;s.phase='battle';s.battle={enemies:[{id}],type:'boss'}
   track(tale,s,{phase:'map',act:3,bosses:2+i},{type:'node'})
   const before=bossChapter('before',3,id)
   assert.equal(tale.current.key,before)
   assert.equal(tale.openings[before+'-mech'],1)
   tale.current=null
   s.battle=null;s.phase='map';s.stats.bosses++
   s.map=[{y:16,type:'boss',bossId:ids[1]}]
   if(i)s.act=4
   track(tale,s,{phase:'battle',act:3,bosses:2+i},{type:'play'})
   if(!i){
    assert.equal(tale.current,null)
    assert(!tale.seen.some(mark=>mark.startsWith('after')))
   }
  }
  const key=bossChapter('after',3,ids[1])
  assert.equal(tale.current.key,key)
  assert.deepEqual(tale.bosses,ids.slice(0,2))
  const pages=script(key,'mech',null,s)
  assert(pages.every(v=>v.part===3&&v.art===biome))
  assert.match(pages.at(-1).lines[1].text,/Корона у нас!/)
  tale.current=null
  followUp(tale,s)
  assert.equal(tale.current.key,'enter4')
  // Другой поход не должен перезаписать место уже прочитанной главы.
  s.biomes.reverse()
  assert.deepEqual(script(key,'mech',null,JSON.parse(JSON.stringify(tale)).routes[key+'-mech']),pages)
 }
})
