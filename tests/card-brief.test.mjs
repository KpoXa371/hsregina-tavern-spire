import test from 'node:test'
import assert from 'node:assert/strict'
import {CARDS,cardInfo} from '../docs/js/engine.mjs'
import {battle} from './stress-builds.mjs'

// Короткие описания в веере выводятся целиком. Длинные заменяет briefParts.
const brief=v=>(v.briefParts??v.parts).map(p=>p.text).join('')
const shield=/(?:^|[^а-яё])щит(?:[ауы]|ов)?(?![а-яё])/i
const effects=[
  [shield,shield],
  [/Блок/i,/Блок/i],
  [/энерги/i,/энерги|⚡/i],
  [/возьмите|берёте|берите по карте|добора карт|да[её]т.*\d+ карт[уы]|получите.* и (две )?карт/i,/добор|карт/i],
  [/лечит|восстанавлива/i,/леч|ХП/i],
  [/теряете \d+ ХП|потеряете \d+ ХП/,/−\d+ ХП/],
  [/(?:^| )Яд/,/(?:^| )Яд/],
  [/Шип/,/Шип/],
  [/Ожог/,/Ожог/],
  [/Слабост|Ослабляет/,/Слабост/],
  [/Уязвимост/,/Уязвимост/],
  [/Дублон/,/Дублон/],
  [/бочк|бочек/i,/бочк|бочек/i],
  [/Самоцвет/i,/Самоцвет/i],
  [/Перерожден/,/Перерожден/],
  [/Облик/,/Облик/],
  [/Снимает (?:весь Блок|один щит|щит)/,/−щит|Снять щит/],
  [/Снижает её Силу/,/−\d+ Силы/]
]

test('Веер сохраняет основные эффекты всех 336 карт и их версий ★',()=>{
  const defs=Object.values(CARDS),missing=[]
  assert.equal(defs.length,336)
  for(const ready of [false,true]){
    const runs=new Map()
    for(const {id,hero} of defs){
      const owner=hero==='all'?'keeper':hero
      if(!runs.has(owner)){
        const s=battle(owner),b=s.battle
        // Проверяем и стартовые реликвии, и первую атаку Пирата.
        b.doubloons=ready?5:0
        if(ready){
          Object.assign(b.status,{shield:1,tavernLevel:5,dex:2,nextEnergy:2})
          b.kegs=2
          if(owner==='pirate'){
            b.spentDoubloons=3
            s.relics.push('redSash')
          }
        }
        runs.set(owner,s)
      }
      const s=runs.get(owner)
      let normal
      for(const gold of [false,true]){
        const c={id,gold}
        s.battle.hand=ready?[c,{id:'gem'}]:[c]
        const v=cardInfo(c,s),short=brief(v),label=id+(gold?' ★':'')+' · '+short
        assert.ok(short.trim()&&short.length<=54,label)
        assert.doesNotMatch(short,/undefined|NaN|Infinity|#|поворот|Срыв \d/i,label)
        assert.equal(v.exhaust,v.desc.endsWith('Сжигание.'),label)
        if(v.exhaust)assert.doesNotMatch(short,/Сжигание\.|Сгорает$/,label)
        if(!gold)normal=v
        else if(v.desc!==normal.desc)assert.notEqual(short,brief(normal),label)
        for(const [full,compact] of effects){
          if(full.test(v.desc)&&!compact.test(short))missing.push(label+' · '+full)
        }
      }
    }
  }
  assert.deepEqual([...new Set(missing)],[])
})

test('Обычная награда за атаку Пирата отделена от Дублонов самой карты',()=>{
  const s=battle('pirate')
  for(const [id,reward] of [['spareDagger',0],['prizeRaid',2],['lastVerdict',3]]){
    s.battle.attacks=0
    assert.ok(brief(cardInfo(id,s)).includes('+'+(reward+1)+' Дублон'))
    s.battle.attacks=1
    const next=brief(cardInfo(id,s))
    if(reward)assert.ok(next.includes('+'+reward+' Дублон'))
    else assert.doesNotMatch(next,/Дублон/)
  }
})

test('Щит от Магнетизма виден отдельно от щитового дрона и расхода щита',()=>{
  const s=battle('mech')
  for(const id of ['north','lodestone','magHammer','magPlate','inductor','coreStar','twinPoles','reverse']){
    for(const gold of [false,true]){
      const v=cardInfo({id,gold},s)
      const op=v.ops.find(([key])=>key==='magnet'||key==='inductor')
      assert.match(brief(v),new RegExp('Магнетизм '+op[gold?2:1]+'( и|,) щит'),id)
    }
  }
})

test('Видны условия Пикирования, бонусы Логова, скидки и выбор микстур',()=>{
  const dragon=battle('dragon'),pack=battle('pack'),keeper=battle('keeper'),alchemist=battle('alchemist')
  for(const gold of [false,true]){
    const read=(id,s)=>brief(cardInfo({id,gold},s))
    for(const id of ['crimsonSky','cliffDrop'])assert.match(read(id,dragon),/½ Блока.*×2.*≤50% ХП врага/)
    for(const id of ['secondSpring','twinSpirit','moonPact'])assert.match(read(id,pack),/Перерождение/)
    const bonus=gold?4:2,den=read('goldDen',pack)
    assert.ok(den.includes('Перерождение +'+bonus+' Блока'))
    assert.ok(den.includes('За духа ★ атака +'+bonus))
    assert.match(read('openMic',keeper),/Блока и карта.*−1⚡/)
    assert.match(read('lastCall',keeper),/скидка −1⚡/i)
    assert.match(read('elixirKit',alchemist),/Микстура.*Блок.*⚡.*карт/)
    assert.match(read('nightBrew',alchemist),/\+2 Шипа.*выбор микстуры.*Яд.*Шипы/i)
  }
})

test('Метка Сжигания учитывает временные карты и повышение Таверны до 6-го уровня',()=>{
  const s=battle('keeper')
  for(const {id,exhaust} of Object.values(CARDS))assert.equal(cardInfo(id).exhaust,exhaust,id)
  assert.equal(cardInfo({id:'guard',temp:true},s).exhaust,true)
  assert.equal(cardInfo('guard',s).exhaust,false)
  s.battle.status.tavernLevel=3
  assert.equal(cardInfo('tapUp',s).exhaust,false)
  assert.equal(cardInfo({id:'tapUp',gold:true},s).exhaust,true)
  assert.equal(cardInfo({id:'tapUp',triplet:true},s).exhaust,true)
})
