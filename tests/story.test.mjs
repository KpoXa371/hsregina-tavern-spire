import test from 'node:test'
import assert from 'node:assert/strict'
import {HEROES,ENEMIES} from '../docs/js/content.mjs'
import {bossPools} from '../docs/js/foes.mjs'
import {allChapters,bossChapter,script,fireside,invite,storyState,merchant} from '../docs/js/story.mjs'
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
 archon:/четвёртая карта.+молния/iu
}

test('В 193 записях все реплики, ответы и итоги умещаются в два коротких предложения',()=>{
 assert.equal(cast.length,6)
 assert.equal(allChapters.length,193)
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
 for(const hero of cast)for(let part=1;part<=3;part++)fireside(hero,part).forEach(check)
})

test('У каждого из 13 боссов своя подсказка и шесть разных ответов героя до и после боя',()=>{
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
 assert.equal(distinct.size,13*6*3)
})

test('Капитан видит свои реликвии и реплики, старые записи доступны под прежними ключами',()=>{
 const intro=script('prologue','pirate')[2]
 const gifts=manga({v:intro,who:'pirate',key:'prologue',prologue:true})
 assert.equal(gifts.split('class="comic-gifts">')[1].split('</div>')[0].match(/<svg\b/g).length,6)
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
