import test from 'node:test'
import assert from 'node:assert/strict'
import {ENEMIES,HEROES} from '../docs/js/content.mjs'
import {scoreFor,arrangeBar,createMusic} from '../docs/js/music.mjs'

const encounter=({id:enemy,act,type},phase=1,seed='spire-a1f1x2')=>({place:'battle',act,type,enemy,phase,seed})
const encounters=Object.values(ENEMIES).flatMap(e=>e.second?[encounter(e),encounter(e,2)]:[encounter(e)])
const maps=[1,2,3,4].map(act=>({place:'map',act})).concat(
  ['harbor','greenhouse','hearth','library'].map(biome=>({place:'map',act:2,biome})))
const scenes=[{place:'home'},{place:'shop'},...maps,...encounters]
const song=(score,start=0)=>Array.from({length:8},(_,bar)=>arrangeBar(score,start+bar))
const drums=['drum','wood','brush','timpani','snare','anvil','kick','hat','crash']
const voicesOf=score=>new Set(song(score).flat().map(n=>n.voice))
function checkVoices(score,required,absent=[]){
  const voices=voicesOf(score)
  for(const name of required)assert(voices.has(name),score.key+' · нет '+name)
  for(const name of absent)assert(!voices.has(name),score.key+' · лишний '+name)
}
function checkBar(score,bar){
  const notes=arrangeBar(score,bar)
  const label=score.key+' · такт '+bar
  assert(notes.length>0,label)
  let last=0
  for(const {step,note,length,level,pan} of notes){
    assert(last<=step&&step<score.beats,label)
    assert(Number.isInteger(note)&&note>=31&&note<=93,label)
    assert(length>0&&length<18,label)
    assert(level>0&&level<.17,label)
    assert(Math.abs(pan)<1,label)
    last=step
  }
  return notes
}

test('Стая · два свистка, рог и струнные слышны в каждом акте, бои сохраняют свои темы',()=>{
  const keys=new Set()
  for(const scene of scenes){
    const base=scoreFor(scene), pack=scoreFor({...scene,hero:'pack'})
    assert(!keys.has(pack.key))
    keys.add(pack.key)
    assert.notEqual(pack.key,base.key)
    if(scene.place==='home')assert.equal(pack.theme,'trail')
    else {
      assert.equal(pack.theme,base.theme)
      assert.deepEqual(pack.chords,base.chords)
      assert.equal(pack.bpm,base.bpm)
      if(base.boss){
        assert.equal(pack.lead,base.lead)
        assert.equal(pack.reply,base.reply)
      }
    }
    const phrase=song(pack)
    const voices=new Set(phrase.flat().map(n=>n.voice))
    for(const voice of ['horn','cello','pipe'])assert(voices.has(voice),pack.key)
    const whistles=phrase[0].filter(n=>n.voice==='pipe'&&n.pan>0)
    assert.equal(whistles.length,2)
    assert.equal(whistles[0].note,whistles[1].note)
    assert.equal(whistles[1].step-whistles[0].step,2)
    for(let i=0;i<32;i++)checkBar(pack,i)
  }
})

test('Стая · Web Audio воспроизводит полную фразу и отпускает все голоса',()=>{
  const {ctx,out,nodes,starts,stops}=audioGraph()
  ctx.startRendering=()=>{}
  ctx.length=ctx.sampleRate*20
  const music=createMusic(ctx,out)
  try{
    music.set({place:'home',hero:'pack'})
    assert(starts.length>100)
    assert.equal(starts.length,stops.length)
    assert(starts.every((t,i)=>t>=0&&t<20&&stops[i]>t))
    assert(!nodes.some(n=>n.type==='square'))
  }finally{music.stop()}
})

test('Владыка Драконов. Тема Гнезда слышна на маршруте и в бою, не заменяя тему босса',()=>{
  assert.equal(scoreFor({place:'home',hero:'dragon'}).theme,'roost')
  for(const scene of scenes.filter(s=>s.place!=='shop')){
    const score=scoreFor({...scene,hero:'dragon'}),base=scoreFor(scene)
    assert.notEqual(score.key,base.key)
    if(base.boss){
      assert.equal(score.theme,scene.enemy)
      assert.deepEqual(score.chords,base.chords)
      assert.equal(score.bpm,base.bpm)
    }
    const notes=song(score).flat()
    assert(notes.some(n=>n.voice==='cello'))
    assert(notes.some(n=>n.voice==='horn'))
    for(const n of notes){
      assert(Number.isInteger(n.note)&&n.note>=31&&n.note<=93,score.key)
      assert(n.step>=0&&n.step<score.beats&&n.length>0&&n.length<18)
    }
  }
})

test('Риф Вождя звучит в размере 6/8. На карте и в рядовых боях остаётся короткий ответ',()=>{
  const home=scoreFor({place:'home',hero:'murloc'})
  assert.equal(home.theme,'reef')
  assert.equal(home.beats,12)
  checkVoices(home,['pizz','flute','lute','bell'])
  for(let i=0;i<32;i++)checkBar(home,i)
  for(const scene of [...maps,...encounters]){
    const base=scoreFor(scene),reef=scoreFor({...scene,hero:'murloc'})
    if(base.boss||base.elite){
      assert.deepEqual(reef,base)
      if(base.boss){
        const intro={...scene,place:'bossIntro'}
        assert.deepEqual(scoreFor({...intro,hero:'murloc'}),scoreFor(intro))
      }
      continue
    }
    assert.notEqual(reef.key,base.key)
    for(const field of ['theme','bpm','chords','call','answer'])assert.deepEqual(reef[field],base[field])
    const first=checkBar(reef,0)
    assert.equal(first.length,arrangeBar(base,0).length+3)
    assert.deepEqual(arrangeBar(reef,1),arrangeBar(base,1))
  }
})

test('Секвенсор воспроизводимо аранжирует каждый бой и все помещения Таверны',()=>{
  const keys=new Set(), voices=new Set()
  for(const scene of scenes){
    const score=scoreFor(scene)
    assert(!keys.has(score.key))
    keys.add(score.key)
    assert(score.bpm>=64&&score.bpm<=158)
    assert.deepEqual(scoreFor(scene),score)
    for(let i=0;i<32;i++){
      const notes=checkBar(score,i)
      assert(notes.length>=10,score.key)
      assert(notes.some(n=>n.voice==='bass'),score.key)
      assert(notes.some(n=>n.voice==='choir'||n.voice==='pad'||n.voice==='organ'),score.key)
      for(const {voice} of notes)voices.add(voice)
    }
  }
  for(const voice of ['bass','bell','brush','choir','drum','flute','harp','keys','lute','pad','wood',
    'timpani','brass','staccato','organ','pizz','anvil','snare'])assert(voices.has(voice),voice)
  for(const scene of maps){
    assert.equal(scoreFor(scene).key,scoreFor({...scene,seed:'other floor'}).key)
  }
})

test('У каждого этапа похода своя партитура. На Привале и после поражения нет ударных',()=>{
  const boss=encounter(ENEMIES.archon)
  const fight=encounter(ENEMIES.rat)
  const stages=[{place:'home'},{place:'shop'},{place:'rest'},{place:'event'},
    {place:'result',won:true},{place:'result',won:false},...maps,fight,{...fight,type:'elite'},
    {...boss,place:'bossIntro'},boss,{...boss,phase:2}]
  const scores=stages.map(scene=>scoreFor(scene))
  const [home,shop,rest,event,win,loss]=scores
  assert.equal(new Set(scores.map(s=>s.key)).size,scores.length)
  assert.equal(new Set(scores.map(s=>JSON.stringify(song(s)))).size,scores.length)
  assert.notEqual(home.theme,shop.theme)
  assert.equal(scoreFor({place:'home',hero:'mech'}).theme,'workshop')
  checkVoices(home,[],['timpani','snare','anvil'])
  checkVoices(shop,['pizz','keys','lute','brush','bass'])
  assert(rest.bpm>=66&&rest.bpm<=70)
  checkVoices(rest,['cello','harp','lute'],drums)
  checkVoices(event,['pizz','bell'])
  assert.notDeepEqual(song(scoreFor({place:'event',biome:'forge'})),song(scoreFor({place:'event',biome:'citadel'})))
  assert.equal(win.theme,'resultWin')
  assert.equal(loss.theme,'resultLoss')
  assert.equal(win.mode,'major')
  assert.equal(loss.mode,'minor')
  assert(win.bpm>loss.bpm)
  checkVoices(win,['harp','bell','choir'])
  assert(voicesOf(win).has('brass')||voicesOf(win).has('horn'))
  checkVoices(loss,['cello'],drums)
  assert(voicesOf(loss).has('harp')||voicesOf(loss).has('keys'))
  for(const score of [rest,event,win,loss])for(let i=0;i<32;i++)checkBar(score,i)
})

test('Ансамбли восьми карт различаются ритмом и тембрами',()=>{
  const parts={
    cellar:['lute','bass','wood'],forge:['keys','wood','anvil'],snow:['organ','bell','harp'],
    harbor:['flute','lute','horn'],greenhouse:['harp','pizz','flute','bell'],
    hearth:['anvil','horn'],library:['keys','pizz','flute','harp'],vault:['choir','organ','bell']
  }
  const rhythms=new Set()
  for(const scene of maps){
    const score=scoreFor(scene)
    checkVoices(score,parts[score.theme])
    const beats={cellar:12,forge:16,harbor:12,hearth:14}[score.theme]
    if(beats)assert.equal(score.beats,beats)
    if(score.theme==='greenhouse')assert.equal(score.mode,'lydian')
    if(score.theme==='hearth')assert.equal(score.mode,'phrygian')
    const attacks=song(score).map(bar=>bar.filter(n=>n.voice==='bass'||drums.includes(n.voice)).map(n=>n.step))
    rhythms.add(JSON.stringify(attacks))
  }
  assert(rhythms.size>=5)
})

test('32 такта · гармония и фактура меняются в бридже. После репризы возвращается исходная тема',()=>{
  for(const scene of [...maps,encounter(ENEMIES.rat),encounter(ENEMIES.archon,2)]){
    const score=scoreFor(scene)
    const sections=[0,8,16,24].map(offset=>song(score,offset))
    assert.equal(new Set(sections.map(s=>JSON.stringify(s))).size,4,score.key)
    const roots=section=>section.map(bar=>bar.find(n=>n.voice==='bass').note%12)
    const texture=section=>section.map(bar=>bar.map(n=>[n.voice,n.step]))
    assert.notDeepEqual(roots(sections[0]),roots(sections[2]),score.key)
    assert.notDeepEqual(texture(sections[0]),texture(sections[2]),score.key)
    assert.deepEqual(sections[0],song(score,32),score.key)
  }
  const archon=scoreFor(encounter(ENEMIES.archon,2))
  const beat=i=>arrangeBar(archon,i).filter(n=>drums.includes(n.voice)).map(n=>[n.voice,n.step])
  for(const end of [7,15,31])assert.notDeepEqual(beat(end),beat(end-2))
  const levels=song(archon).flat().filter(n=>n.voice==='bass').map(n=>n.level)
  assert(new Set(levels).size>1)
})

test('В бою слышен биом. Элитная встреча добавляет вступление, стаккато и литавры',()=>{
  const fight=encounter(ENEMIES.rat)
  const elite=scoreFor({...fight,type:'elite'})
  assert.notDeepEqual(song(scoreFor({...fight,biome:'forge'})),song(scoreFor({...fight,biome:'harbor'})))
  checkVoices(elite,['staccato','timpani'])
  assert.notDeepEqual(checkBar(elite,-1),arrangeBar(elite,0))
  const rhythm=score=>song(score).map(bar=>bar.filter(n=>drums.includes(n.voice)).map(n=>n.step))
  assert.notDeepEqual(rhythm(elite),rhythm(scoreFor(fight)))
})

test('У каждого врага своя партия. В новом столкновении меняются фактура и ритм',()=>{
  const parts=new Set()
  for(const scene of encounters){
    const score=scoreFor(scene)
    const serialized=JSON.stringify(song(score))
    assert(!parts.has(serialized),score.key)
    parts.add(serialized)
    if(!score.boss){
      const varied=Array.from({length:15},(_,n)=>scoreFor({...scene,seed:'node'+n}))
      assert(new Set(varied.map(s=>s.bpm)).size>1)
      assert(new Set(varied.map(s=>s.bass.join())).size>1)
      assert(new Set(varied.map(s=>s.chords.join())).size>1)
      if(score.elite)assert.equal(score.bpm,scoreFor({...scene,type:'fight'}).bpm+15)
    }
  }
})

test('У всех 27 боссов прелюдия подводит к собственной теме, а вторая фаза усиливает оркестр',()=>{
  const bosses=Object.values(ENEMIES).filter(e=>e.second)
  assert.equal(bosses.length,27)
  const preludes=new Set()
  for(const e of bosses){
    const intro=scoreFor({...encounter(e),place:'bossIntro'})
    const a=scoreFor(encounter(e)),b=scoreFor(encounter(e,2))
    assert.equal(a.theme,e.id)
    assert.equal(intro.theme,a.theme)
    assert.equal(intro.beats,a.beats)
    assert.equal(intro.bpm,a.bpm)
    assert.deepEqual(intro.chords,a.chords)
    checkVoices(intro,['organ','bass','choir'],[...drums,'brass'])
    preludes.add(JSON.stringify(song(intro)))
    for(let bar=0;bar<32;bar++)checkBar(intro,bar)
    const fanfare=[checkBar(a,-2),checkBar(a,-1)]
    assert(fanfare.flat().some(n=>n.voice==='timpani'),e.id)
    assert.notDeepEqual(fanfare,song(a).slice(0,2),e.id)
    assert.equal(b.theme,a.theme)
    assert(b.bpm-a.bpm>=14&&b.bpm-a.bpm<=18,e.id)
    checkVoices(b,['timpani','staccato','brass','choir'])
    assert([...voicesOf(b)].some(v=>drums.includes(v)&&v!=='timpani'),e.id)
    assert(song(b).flat().length>song(a).flat().length)
    assert.deepEqual(a.chords,b.chords)
  }
  assert.equal(preludes.size,bosses.length)
})

test('Грани Архонта меняют сопровождение, сохраняя тему, темп и число нот',()=>{
  const archon=encounter(ENEMIES.archon)
  for(const scene of [{...archon,place:'bossIntro'},archon,{...archon,phase:2}]){
    const base=scoreFor(scene),variations=new Set()
    assert.deepEqual(scoreFor({...scene,facet:'chaos'}),base)
    for(const facet of ['chaos','mirror','clock','prisms']){
      const score=scoreFor({...scene,facet})
      assert.equal(score.theme,'archon')
      for(const field of ['bpm','beats','root','mode','chords','bridgeChords','call','answer','motif'])
        assert.deepEqual(score[field],base[field],field)
      for(let bar=0;bar<32;bar++){
        const notes=checkBar(score,bar)
        assert.equal(notes.length,arrangeBar(base,bar).length)
      }
      variations.add(JSON.stringify(song(score)))
    }
    assert.equal(variations.size,4)
  }
  const lich=encounter(ENEMIES.lich)
  assert.deepEqual(scoreFor({...lich,facet:'mirror'}),scoreFor(lich))
})

test('Оркестровые профили отличают боссов уже в первой фазе',()=>{
  const parts={
    archon:['organ','choir','timpani','brass'],lich:['organ','bell','choir'],bellringer:['organ','bell'],
    baron:['anvil','bass'],tideQueen:['lute','timpani'],dealer:['drum','bass'],
    orchidHunter:['staccato','flute'],inkJudge:['keys','organ']
  }
  for(const [id,voices] of Object.entries(parts))checkVoices(scoreFor(encounter(ENEMIES[id])),voices)
})

test('Боссы и элита входят с барабанной сбивкой. Тарелка отмечает начало каждой секции',()=>{
  const action=['kick','hat','crash','drive','snare','timpani','brass','staccato']
  for(const scene of encounters){
    const score=scoreFor(scene)
    if(!score.boss&&!score.elite){
      checkVoices(score,[],['kick','hat','crash','drive'])
      continue
    }
    const {beats,key,second}=score
    checkVoices(score,action,['brush'])
    if(!second){
      const fill=checkBar(score,-1).filter(n=>n.step>=beats-4)
      for(const voice of ['snare','timpani'])assert(fill.some(n=>n.voice===voice),key)
    }
    for(let i=0;i<32;i++){
      const bar=arrangeBar(score,i)
      const steps=voice=>bar.filter(n=>n.voice===voice).map(n=>n.step)
      assert.equal(steps('brush').length,0,key)
      assert(bar.some(n=>n.lead),key)
      assert.deepEqual(steps('crash'),i%8===0?[0]:[],key)
      assert(steps('kick').includes(0)&&steps('brass').includes(0),key)
      assert.equal(steps('hat').length,second?beats:beats/2,key)
      assert(steps('staccato').length>=(second?beats:beats/2),key)
      if(second){
        assert(steps('kick').includes(1),key)
        if(i===0)assert(steps('snare').includes(.5)&&steps('timpani').includes(1),key)
        if(i%4===3)for(const voice of ['snare','timpani'])assert(steps(voice).filter(s=>s>=beats-4).length>=2,key)
      }
    }
  }
})

test('Пульс и сила акцентов растут от обычного боя к боссу и ещё раз при смене фазы',()=>{
  const rhythm=new Set([...drums,'drive','staccato'])
  const measure=(score,offset)=>{
    const notes=song(score,offset).flat().filter(n=>rhythm.has(n.voice))
    const seconds=8*score.beats*15/score.bpm
    return {hits:notes.length/seconds,energy:notes.reduce((sum,n)=>sum+n.level**2,0)/seconds}
  }
  for(const enemy of Object.values(ENEMIES).filter(e=>e.second)){
    const a=scoreFor(encounter(enemy)),b=scoreFor(encounter(enemy,2))
    const regular=scoreFor({...encounter(ENEMIES.rat),act:enemy.act,biome:a.profile})
    assert(a.bpm>=118&&a.bpm<=136&&b.bpm>=134&&b.bpm<=156,a.key)
    for(const offset of [0,8,16,24]){
      const basic=measure(regular,offset),first=measure(a,offset),second=measure(b,offset)
      for(const field of ['hits','energy']){
        assert(first[field]>basic[field]&&second[field]>first[field],a.key+' · '+offset+' · '+field)
      }
    }
    const kicks=offset=>arrangeBar(a,offset).filter(n=>n.voice==='kick').map(n=>n.step)
    assert.notDeepEqual(kicks(0),kicks(16),a.key)
    assert(kicks(16).length>=kicks(0).length,a.key)
    if(['cellar','harbor'].includes(a.profile))assert.equal(a.beats,12,a.key)
    if(a.profile==='greenhouse')assert.equal(a.beats,14,a.key)
    if(['snow','library'].includes(a.profile))checkVoices(a,['organ','choir','bell'])
    if(['forge','hearth'].includes(a.profile))checkVoices(a,['drive','anvil','keys'])
  }
})

test('У восьми героев сохраняется партия солиста каждого босса в обеих фазах',()=>{
  const melody=score=>song(score).flat().filter(n=>n.lead)
  for(const scene of encounters.filter(s=>s.type==='boss')){
    const base=scoreFor(scene),line=melody(base)
    assert(line.length,base.key)
    for(const hero of Object.keys(HEROES)){
      const s=scoreFor({...scene,hero})
      for(const field of ['theme','bpm','chords','call','answer'])assert.deepEqual(s[field],base[field],s.key)
      assert.deepEqual(melody(s),line,s.key)
    }
  }
  for(const place of ['home','shop','rest','event','resultLoss']){
    for(const hero of Object.keys(HEROES))checkVoices(scoreFor({place,hero}),[],['kick','hat','crash','drive'])
  }
})

// Часы управляются тестом. Проверяем реальные команды планировщика к Web Audio.
function audioGraph(){
  const nodes=[],starts=[],stops=[],targets=[]
  const ctx=new EventTarget()
  const param=()=>({
    setValueAtTime(value,t){assert(Number.isFinite(value)&&t>=0);this.value=value;this.when=t},
    linearRampToValueAtTime(value,t){assert(Number.isFinite(value)&&t>=0)},
    exponentialRampToValueAtTime(value,t){assert(value>0&&t>=0)},
    setTargetAtTime(value,t,delay){this.target=value;targets.push({value,t,delay})},
    cancelScheduledValues(t){assert(t>=0)}
  })
  const node=()=>{
    const audio={
      gain:param(),pan:param(),frequency:param(),detune:param(),Q:param(),
      connect(to){assert(to);audio.to=to;return to},disconnect(){audio.detached=true},setPeriodicWave(){},
      start(t){this.startAt=t;starts.push(t)},stop(t){this.stopAt=t;stops.push(t)}
    }
    nodes.push(audio)
    return audio
  }
  Object.assign(ctx,{
    currentTime:0,state:'running',sampleRate:24000,
    createGain:node,createOscillator:node,createBufferSource:node,createStereoPanner:node,
    createBiquadFilter:node,createDelay:()=>Object.assign(node(),{delayTime:param()}),createPeriodicWave:node,
    createWaveShaper:()=>Object.assign(node(),{curve:null}),
    createBuffer(channels,size){
      const channel=new Float32Array(size)
      return {getChannelData:()=>channel}
    }
  })
  return {ctx,out:node(),nodes,starts,stops,targets}
}

test('Музыка плавно приглушается на 5–6 дБ и возвращается после последнего акцента',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {ctx,out,targets,nodes}=audioGraph()
  const music=createMusic(ctx,out)
  music.duck(550)
  assert.deepEqual(targets,[])
  music.set({place:'home'})
  ctx.currentTime=1
  music.duck(550,110)
  const [soft,back]=targets.slice(-2)
  const silence=nodes.find(n=>n.to===out).gain
  assert.equal(silence.value,0)
  assert.equal(silence.when,1)
  assert.equal(soft.t,1.11)
  const db=20*Math.log10(soft.value)
  assert(db>=-6&&db<=-5)
  assert.equal(back.t,1.55)
  assert.equal(back.value,1)
  assert(back.delay>soft.delay&&soft.delay>0)
  ctx.currentTime=1.05
  music.duck(1000)
  assert.deepEqual(targets.at(-2),soft,'Фанфары не прерывают паузу перед ударом')
  assert.equal(targets.at(-1).t,2.05)
  ctx.currentTime=1.5
  music.duck(200)
  assert.equal(targets.at(-2).t,1.5)
  assert.equal(targets.at(-1).t,2.05,'Более короткий акцент не обрывает предыдущий')
  music.stop()
})

test('Перерисовка не обрывает мелодию, соседние темы плавно сменяют друг друга, скрытие ставит музыку на паузу',()=>{
  const {ctx,out,nodes,starts,stops,targets}=audioGraph()
  const music=createMusic(ctx,out)
  try{
    music.set({place:'home'})
    const initial=starts.length
    assert(initial>3)
    music.set({place:'home',act:3})
    assert.equal(starts.length,initial)
    ctx.currentTime=.5
    music.set({place:'map',act:3})
    const fades=targets.filter(t=>t.value===0||t.value===1)
    assert.deepEqual(fades.map(e=>e.value),[1,0,1].flatMap(v=>Array(6).fill(v)))
    assert(fades[6].delay>.2&&fades[12].delay>.1)
    ctx.state='suspended'
    ctx.dispatchEvent(new Event('statechange'))
    const before=starts.length
    ctx.currentTime=63
    ctx.dispatchEvent(new Event('statechange'))
    assert.equal(starts.length,before)
    ctx.state='running'
    ctx.dispatchEvent(new Event('statechange'))
    assert(starts.length>before&&starts.length-before<30)
    assert(starts.slice(before).every(t=>t>=63))
    assert(!nodes.some(n=>n.type==='square'))
    assert.equal(starts.length,stops.length)
    for(let i=0;i<starts.length;i++)assert(stops[i]>starts[i])
  }finally{music.stop()}
  const after=starts.length
  assert.equal(targets.at(-1).value,0)
  ctx.currentTime=90
  ctx.dispatchEvent(new Event('statechange'))
  assert.equal(starts.length,after)
})

test('Палубная тема, четыре карты без низких духовых и очистка источников',()=>{
 const tide=scoreFor({place:'home',hero:'pirate'})
 assert.equal(tide.theme,'tide')
 assert.notDeepEqual(song(tide),song(scoreFor({place:'home'})))
 for(const act of [1,2,3,4])for(const hero of ['pack','pirate','keeper','mech','alchemist','chrono']){
  for(const n of song(scoreFor({place:'map',act,hero})).flat()){
   assert(n.note>=(n.voice==='bass'?41:['horn','cello'].includes(n.voice)?52:49))
  }
 }
 const {ctx,out,nodes,starts}=audioGraph()
 const music=createMusic(ctx,out)
 try{
  music.set({place:'map',hero:'pack'})
  assert(nodes.some(n=>n.type==='highpass'&&n.frequency.value===130))
  assert(nodes.some(n=>n.delayTime?.target===scoreFor({place:'map',hero:'pack'}).space[0]))
  const sources=nodes.filter(n=>n.onended)
  assert.equal(starts.length,sources.length)
  for(const n of sources)n.onended()
  assert(sources.every(n=>n.detached))
 }finally{music.stop()}
})

test('Семь биомов сохраняют собственную тему независимо от номера акта',()=>{
 const themes=['cellar','forge','citadel','harbor','greenhouse','hearth','library'].map(biome=>{
  const map=act=>scoreFor({place:'map',act,biome})
  assert.deepEqual(song(map(1)),song(map(3)))
  return map(1).theme
 })
 assert.equal(new Set(themes).size,7)
})

test('Облегчённый синтез играет без панорамирования и эха, переключается на ходу',()=>{
 const {ctx,out,starts}=audioGraph()
 let delays=0,panners=0
 const {createDelay,createStereoPanner}=ctx
 ctx.createDelay=()=>{delays++;return createDelay()}
 ctx.createStereoPanner=()=>{panners++;return createStereoPanner()}
 const music=createMusic(ctx,out,true)
 try{
  music.set({place:'map',biome:'harbor'})
  assert(starts.length>0)
  assert.equal(delays,0)
  assert.equal(panners,0)
  music.setLight(false)
  music.set({place:'map',biome:'greenhouse'})
  assert.equal(delays,1)
  assert(panners>0)
  const before=panners
  music.setLight(true)
  music.set({place:'map',biome:'library'})
  assert.equal(panners,before)
 }finally{music.stop()}
})

test('Комикс, разгон и вторая фаза Архонта идут на одной сетке без затухания',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {ctx,out,starts,targets}=audioGraph()
  const music=createMusic(ctx,out)
  const scene={place:'battle',type:'boss',act:4,enemy:'archon',seed:'tower'}
  const before=scoreFor({...scene,place:'bossIntro'}),first=scoreFor(scene),second=scoreFor({...scene,phase:2})
  const advance=()=>{
    ctx.currentTime+=.18
    t.mock.timers.tick(180)
  }
  music.set({...scene,place:'bossIntro'})
  advance()
  music.set(scene)
  const attack=.018+before.beats/2*15/before.bpm
  while(ctx.currentTime<attack+.05)advance()
  const at=time=>starts.filter(n=>Math.abs(time-n)<1e-6).length
  assert(at(attack)>=4,'Литавры, медь и бас вступают на границе полутакта')
  const tick=15/first.bpm
  const next=attack+6*tick // Первая группа размера 7/8 занимает шесть шестнадцатых.
  music.set({...scene,phase:2})
  music.set({...scene,phase:2})
  while(ctx.currentTime<next+.5)advance()
  assert(at(next)>=5)
  assert(at(next+.5*15/second.bpm)>0,'Дробь уже в новом темпе')
  assert(!targets.some(t=>t.value===0))
  assert.equal(targets.filter(t=>t.value===1).length,6)
  music.stop()
})

test('За полный цикл Архонта число шин постоянно, лимит учитывает хвосты каждой ноты',()=>{
  for(const light of [false,true]){
    const {ctx,out,starts,stops,nodes}=audioGraph()
    const pans=[]
    ctx.createStereoPanner=()=>{const p=ctx.createGain();pans.push(p);return p}
    Object.assign(ctx,{startRendering(){},length:ctx.sampleRate*60,state:'suspended'})
    const music=createMusic(ctx,out,light)
    music.set({place:'battle',act:4,enemy:'archon',phase:2})
    assert(starts.length>500)
    assert.equal(starts.length,stops.length)
    assert.deepEqual(pans.map(p=>p.pan.value),light?[]:[-.45,-.22,0,.22,.45])
    assert.equal(nodes.filter(n=>n.delayTime).length,light?0:1)
    let count=0
    const points=[...starts.map(t=>[t,1]),...stops.map(t=>[t,-1])].sort((a,b)=>a[0]-b[0]||a[1]-b[1])
    for(const [,d] of points){
      count+=d
      assert(count>=0&&count<=(light?12:20))
    }
    const sources=nodes.filter(n=>n.onended)
    assert.equal(sources.length,starts.length)
    for(const src of sources){
      const last=src.to.type?src.to:src,env=last.to
      src.onended()
      assert(src.detached&&last.detached&&env.detached&&!src.onended)
    }
    music.stop()
  }
})

test('Скрытая вкладка не назначает ноты, при возврате используются прежние каналы',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const page=new EventTarget()
  const saved=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:page,configurable:true})
  t.after(()=>saved?Object.defineProperty(globalThis,'document',saved):delete globalThis.document)
  const {ctx,out,nodes,starts}=audioGraph()
  let pans=0
  ctx.createStereoPanner=()=>{pans++;return ctx.createGain()}
  const music=createMusic(ctx,out)
  music.set({place:'shop'})
  const size=starts.length
  page.hidden=true
  page.dispatchEvent(new Event('visibilitychange'))
  ctx.currentTime=85
  t.mock.timers.tick(85000)
  assert.equal(starts.length,size)
  page.hidden=false
  page.dispatchEvent(new Event('visibilitychange'))
  assert(starts.length>size&&starts.slice(size).every(t=>t>=85))
  for(let i=0;i<5;i++){music.setLight(true);music.setLight(false)}
  assert.equal(pans,5)
  assert.equal(nodes.filter(n=>n.delayTime).length,1)
  music.stop()
})

test('Во второй фазе Архонта ритм, рифф, медь, свистки Стаи и солист звучат на всех долях партитуры',()=>{
  const scene={...encounter(ENEMIES.archon,2),facet:'prisms',hero:'pack'}
  const score=scoreFor(scene),tick=15/score.bpm
  const expected=[0,8,16,24].flatMap(start=>song(score,start)).flatMap((bar,i)=>bar.map(note=>({
    ...note,startAt:.018+(i*score.beats+note.step)*tick
  })))
  const at=n=>Math.round(n.startAt*1e6)
  const part=voice=>expected.filter(n=>n.voice===voice)
  for(const light of [false,true]){
    const {ctx,out,starts,stops,nodes}=audioGraph()
    ctx.startRendering=()=>{}
    ctx.length=Math.floor(ctx.sampleRate*(.018+32*score.beats*tick))
    const music=createMusic(ctx,out,light)
    music.set(scene)
    const sources=nodes.filter(n=>n.onended)
    assert.equal(sources.length,starts.length)
    assert.equal(stops.length,starts.length)
    const points=[...starts.map(t=>[t,1]),...stops.map(t=>[t,-1])].sort((a,b)=>a[0]-b[0]||a[1]-b[1])
    let active=0
    for(const [,d] of points){
      active+=d
      assert(active>=0&&active<=(light?12:22))
    }
    // У каждого из двух барабанов один буфер. Оба хэта и длинный удар используют одну тарелку.
    const hits=sources.filter(n=>n.buffer)
    const buffers=[...new Set(hits.map(n=>n.buffer))]
    assert.equal(buffers.length,3)
    for(const voices of [['kick'],['snare'],['hat','crash']]){
      const times=expected.filter(n=>voices.includes(n.voice)).map(at)
      const rows=buffers.map(buf=>hits.filter(n=>n.buffer===buf)).find(group=>group.length===times.length)
      assert.deepEqual(rows?.map(at),times,voices.join('/'))
      const data=rows[0].buffer.getChannelData(0)
      assert(data.every(Number.isFinite)&&data.some(x=>x>.1))
      if(voices.includes('crash'))assert(new Set(rows.map(n=>Math.round((n.stopAt-n.startAt)*1000))).size>=3)
    }
    const pitches=sources.filter(n=>!n.buffer)
    const midi=n=>69+12*Math.log2(n.frequency.value/440)
    const played=pitches.map(n=>at(n)+'/'+Math.round(midi(n)))
    for(const n of expected.filter(n=>n.lead||n.voice==='pipe')){
      const i=played.indexOf(at(n)+'/'+n.note)
      assert(i>=0,n.voice+' · '+at(n))
      played.splice(i,1)
    }
    // Только литавры начинают удар вне равномерной темперации.
    assert.deepEqual(pitches.filter(n=>Math.abs(midi(n)-Math.round(midi(n)))>.1).map(at),part('timpani').map(at))
    assert.deepEqual(pitches.filter(n=>n.to.type==='lowpass').map(at),part('brass').map(at))
    const shapers=nodes.filter(n=>n.curve)
    assert.equal(shapers.length,1)
    const [{curve,to}]=shapers
    assert.equal(curve[curve.length>>1],0)
    assert(curve[0]<0&&curve.at(-1)>0&&curve.every(Number.isFinite))
    assert.equal(to.type,'lowpass')
    assert.equal(to.frequency.value,2400)
    assert.deepEqual(pitches.filter(n=>n.to.to===shapers[0]).map(at),part('drive').map(at))
    for(const src of sources){
      const env=src.to.type?src.to.to:src.to
      src.onended()
      assert(src.detached&&src.to.detached&&env.detached&&!src.onended)
    }
    assert(!shapers[0].detached)
    music.stop()
  }
})

test('При смене фазы посреди такта в экономном режиме хватает голосов для аккорда и дроби',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {ctx,out,nodes}=audioGraph()
  const music=createMusic(ctx,out,true)
  const fight={...encounter(ENEMIES.archon),hero:'dragon'}
  const first=scoreFor(fight),second=scoreFor({...fight,phase:2})
  const advance=()=>{ctx.currentTime+=.18;t.mock.timers.tick(180)}
  const drop=.018+(2*first.beats+6)*15/first.bpm
  music.set(fight)
  while(ctx.currentTime<drop-.7)advance()
  music.set({...fight,phase:2})
  while(ctx.currentTime<drop+.1)advance()
  const at=step=>nodes.filter(n=>Math.abs(n.startAt-drop-step*15/second.bpm)<1e-6)
  assert.equal(at(0).filter(n=>n.buffer).length,3,'Бочка, закрытый хэт и тарелка')
  assert.equal(at(0).filter(n=>n.to.type==='lowpass').length,2,'Медный аккорд')
  assert.equal(at(.5).filter(n=>n.buffer).length,1,'Малый барабан')
  const shapers=nodes.filter(n=>n.curve)
  assert.equal(shapers.length,1)
  for(const step of [0,1])assert(at(step).some(n=>n.to.to===shapers[0]),'Двойной рифф')
  music.stop()
  t.mock.timers.tick(500)
  assert(shapers[0].to.detached,'При остановке выход общей шины отсоединён')
})
