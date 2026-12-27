import test from 'node:test'
import assert from 'node:assert/strict'
import {HEROES,ENEMIES} from '../docs/js/content.mjs'
import {bossPools} from '../docs/js/foes.mjs'
import {allChapters,bossChapter,script,fireside,invite,storyState,merchant,migrateStory,track,chooseStory,storyPerk,perkLabel,prizeAside} from '../docs/js/story.mjs'
import {createRun} from '../docs/js/engine.mjs'
import {manga} from '../docs/js/comic.mjs'
import {bossLore} from '../docs/js/lore.mjs'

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
 archon:/четвёртая карта.+молния/iu
}

test('В 330 записях все реплики, ответы и итоги умещаются в два коротких предложения',()=>{
 assert.equal(cast.length,7)
 assert.equal(allChapters.length,330)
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

test('У каждого из 19 боссов своя подсказка и семь разных ответов героя до и после боя',()=>{
 const ids=bossPools.flat()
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
 assert.equal(distinct.size,19*7*3)
})

test('Капитан видит свои реликвии и реплики, старые записи доступны под прежними ключами',()=>{
 const intro=script('prologue','pirate')[3]
 const gifts=manga({v:intro,who:'pirate',key:'prologue',prologue:true})
 assert.equal(gifts.split('class="comic-gifts">')[1].split('</div>')[0].match(/<svg\b/g).length,7)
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
   if(act===1&&i===0)assert.equal(s.gold,snap.gold+10)
   if(act===2&&i===1)assert.equal(s.maxHp,snap.maxHp+2)
   if(act===3&&i===1)assert.equal(s.gold,snap.gold+16)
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
  assert.equal(new Set(cast.map(hero=>script('mid'+act,hero).at(-1).outcomes[i])).size,7)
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
