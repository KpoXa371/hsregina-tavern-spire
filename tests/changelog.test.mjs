import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {icon} from '../docs/js/art.mjs'
import {CURRENT_PATCH,PATCH_NOTES,markPatchSeen,shouldShowPatchNote} from '../docs/js/changelog.mjs'
import {createUpdateCheck,isNewerVersion,updateReloadUrl} from '../docs/js/updates.mjs'

test('Версия игры, файл обновлений и первая запись новостей совпадают',()=>{
 const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
 assert.equal(CURRENT_PATCH,'6.2.0')
 assert.equal(read('../package.json').version,CURRENT_PATCH)
 assert.deepEqual(read('../docs/version.json'),{version:CURRENT_PATCH})
})

test('Обновление сравнивает три числа и отвергает некорректные версии',()=>{
 for(const version of ['6.2.1','6.3.0','7.0.0'])assert.equal(isNewerVersion(version),true,version)
 for(const version of ['5.10.0','5.9.1'])assert.equal(isNewerVersion(version,'5.9.0'),true,version)
 assert.equal(isNewerVersion('5.9.10','5.9.9'),true)
 for(const version of ['6.2.0','6.1.1','6.1.0','6.0.0','5.10.0','5.9.0','5.8.99','4.99.99'])assert.equal(isNewerVersion(version),false,version)
 for(const bad of ['','5.10','6.0.0.1','6.a.0','v6.0.0','6.0.-1','06.0.0','6.0.0 ','6.0.0-rc.1',null,42,['6.0.0']]){
  assert.equal(isNewerVersion(bad),false)
  assert.equal(isNewerVersion('6.0.0',bad),false)
 }
})

test('Перезагрузка меняет только параметр версии и сохраняет фрагмент Telegram целиком',()=>{
 const page='https://example.org/spire/index.html'
 const hash='#tgWebAppData=user%3D%257B%2522id%2522%253A7%257D%26hash%3Da%2Bb%2Fc%3D&tgWebAppVersion=8.0&x=?v=old#end'
 assert.equal(updateReloadUrl(page+hash,'5.10.0'),page+'?v=5.10.0'+hash)
 assert.equal(updateReloadUrl(page+'?lang=ru&v=5.9.0&v=5.8.0'+hash,'5.9.1'),page+'?lang=ru&v=5.9.1'+hash)
 assert.equal(updateReloadUrl(page,'6.0.0'),page+'?v=6.0.0')
})

test('Проверка обновлений ограничивает частоту даже при ошибках и останавливается после успеха',async t=>{
 let now=0
 t.mock.method(Date,'now',()=>now)
 const requests=t.mock.method(globalThis,'fetch',async()=>{
  if(!now)throw new Error('offline')
  if(now===600000)return {ok:false,json:async()=>({version:'6.2.1'})}
  if(now===1200000)return {ok:true,json:async()=>{throw new SyntaxError()}}
  return {ok:true,json:async()=>({version:now===1800000?CURRENT_PATCH:'6.2.1'})}
 })
 const found=[],check=createUpdateCheck(version=>found.push(version))
 for(let i=0;i<5;i++){
  now=i*600000
  await Promise.all([check(),check()])
  now+=599999
  await check()
 }
 now+=1
 await check()
 assert.equal(requests.mock.callCount(),5)
 for(const [i,call] of requests.mock.calls.entries()){
  const [url,options]=call.arguments
  assert.equal(url,'./version.json?t='+i*600000)
  assert.equal(options.cache,'no-store')
  assert.ok(options.signal instanceof AbortSignal)
 }
 assert.deepEqual(found,['6.2.1'])
})

test('Через четыре секунды проверка отменяет зависший запрос без уведомления',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 let signal
 t.mock.method(globalThis,'fetch',(_,options)=>new Promise((resolve,reject)=>{
  signal=options.signal
  signal.addEventListener('abort',()=>reject(signal.reason))
 }))
 const check=createUpdateCheck(()=>assert.fail('Нет ответа сервера'))
 const pending=check()
 t.mock.timers.tick(3999)
 assert.equal(signal.aborted,false)
 t.mock.timers.tick(1)
 assert.equal(signal.aborted,true)
 await pending
})

test('Что нового · первая запись задаёт версию, у каждого пункта есть значок и текст',()=>{
 assert.equal(CURRENT_PATCH,PATCH_NOTES[0].version)
 assert.equal(CURRENT_PATCH,'6.2.0')
 assert.equal(PATCH_NOTES[0].title,'Что нового · v6.2')
 assert.equal(PATCH_NOTES[0].items[0].title,'Холодный Шпиль')
 assert.equal(PATCH_NOTES[1].version,'6.1.1')
 assert.equal(PATCH_NOTES[1].title,'Что нового · v6.1.1')
 assert.deepEqual(PATCH_NOTES[1].items.map(t=>t.title),['Живые пейзажи на карте','Новогодние гирлянды'])
 assert.equal(PATCH_NOTES[2].version,'6.1.0')
 assert.equal(PATCH_NOTES[2].title,'Что нового · v6.1')
 const updates=PATCH_NOTES[2].items.map(t=>t.title+' '+t.text).join(' ')
 for(const part of ['Telegram','телефоне','ПК','Бесконечный Шпиль','XV','каждого акта','+25%','рейтинг'])assert(updates.includes(part),part)
 const archive=PATCH_NOTES.slice(3)
 assert.equal(archive[0].version,'6.0.0')
 assert.equal(archive[0].title,'Что нового · v6.0')
 assert.equal(archive[0].items.length,7)
 const latest=archive[0].greeting+' '+archive[0].items.map(t=>t.title+' '+t.text).join(' ')
 for(const part of ['Вождь Мурлоков и Прибоя','Прилив','5 веток','72 карты','11 реликвий','4 зелья','главы и музыка','значки статусов','27 боссов'])assert(latest.includes(part),part)
 assert.equal(archive[1].title,'Что нового · v5.10')
 assert.equal(archive[1].items.length,5)
 const previous=archive[1].items.map(t=>t.title+' '+t.text).join(' ')
 for(const part of ['35 веток','Универсальные аксессуары','В Таверну','Рейтинг','Настройки','Обучение'])assert(previous.includes(part),part)
 assert.deepEqual(archive.slice(1,8).map(p=>p.version),['5.10.0','5.9.0','5.8.0','5.7.0','5.6.0','5.5.0','5.4.0'])
 assert.equal(archive[2].title,'Что нового · v5.9')
 assert.equal(archive[3].title,'Что нового · v5.8')
 assert.equal(archive[4].title,'Что нового · v5.7')
 const news=archive[2].items.map(t=>t.title+' '+t.text).join(' ')
 for(const part of ['231','35','28','20','27','Четыре Грани'])assert(news.includes(part),part)
 assert.equal(new Set(PATCH_NOTES.map(p=>p.version)).size,PATCH_NOTES.length)
 for(const patch of PATCH_NOTES){
  assert.match(patch.version,/^\d+\.\d+\.\d+$/)
  assert.ok(patch.title&&patch.greeting&&patch.items.length)
  for(const item of patch.items){
   assert.ok(item.title&&item.text)
   assert.ok(item.icon==='star'||icon(item.icon)!==icon('unknown'),item.icon)
  }
 }
 const v54=PATCH_NOTES.find(p=>p.version==='5.4.0')
 assert.equal(v54.title,'Что нового · v5.4')
 assert.equal(v54.items.length,5)
})

test('Новичок пропускает новости, а у вернувшегося игрока сюжет имеет приоритет',()=>{
 const account={profile:{runs:0}}
 assert.equal(shouldShowPatchNote(account,{isNewPlayer:true,hasStory:false}),false)
 const returning={isNewPlayer:false,hasStory:false}
 assert.equal(shouldShowPatchNote(account,returning),true)
 account.profile.seenPatch='5.3.1'
 assert.equal(shouldShowPatchNote(account,{...returning,hasStory:true}),false)
 assert.equal(shouldShowPatchNote(account,returning),true)
})

test('Отметка сохраняется в профиле и отключает повторный показ только для текущей версии',()=>{
 const profile=Object.freeze({runs:4,seenPatch:'5.3.1',name:'Янтарный Лис'})
 const saved=JSON.parse(JSON.stringify(markPatchSeen(profile)))
 assert.deepEqual(saved,{...profile,seenPatch:CURRENT_PATCH})
 assert.equal(shouldShowPatchNote({profile:saved},{isNewPlayer:false,hasStory:false}),false)
 assert.deepEqual(markPatchSeen(saved,'5.3.1'),profile)
})
