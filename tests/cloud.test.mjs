import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { hasCloud, readCloud, writeCloud } from '../docs/js/cloud.mjs'

const previous = globalThis.Telegram
test.after(() => {
  if (previous === undefined) delete globalThis.Telegram
  else globalThis.Telegram = previous
})

function mock() {
  const values = new Map(), writes = [], removed = [], faults = {}
  let sequence = 0
  function reply(method, args, action, callback) {
    const n = ++sequence
    queueMicrotask(() => {
      const bad = faults[method]?.(args, n)
      if (bad === 'lost') return
      if (bad === 'false') return callback(null, false)
      if (bad === 'error') return callback(new Error('secret-in-transport'))
      if (bad === 'delay') return setTimeout(() => callback(null, action()), 50)
      const value = action()
      if (bad === 'ack') return callback(new Error('ack-lost'))
      callback(null, value)
    })
  }
  const db = {
    getKeys(callback) { reply('getKeys', [], () => [...values.keys()], callback) },
    getItem(key, callback) { reply('getItem', [key], () => values.get(key) ?? '', callback) },
    getItems(keys, callback) {
      assert.ok(keys.length > 0 && keys.length <= 24)
      reply('getItems', keys, () => Object.fromEntries(keys.map(k => [k, values.get(k) ?? ''])), callback)
    },
    setItem(key, value, callback) {
      reply('setItem', [key, value], () => {
        assert.match(key, /^[a-zA-Z0-9_-]{1,128}$/)
        assert.ok(value.length > 0 && value.length <= 4096)
        assert.ok(values.size < 1024 || values.has(key))
        writes.push(key)
        values.set(key, value)
        return true
      }, callback)
    },
    removeItems(keys, callback) {
      assert.ok(keys.length > 0 && keys.length <= 24)
      reply('removeItems', keys, () => {
        removed.push(...keys)
        for (const key of keys) values.delete(key)
        return true
      }, callback)
    }
  }
  globalThis.Telegram = { WebApp: { initData: 'test', isVersionAtLeast: x => x === '6.9', CloudStorage: db } }
  return { values, writes, removed, faults, db }
}
const manifest = k => k.startsWith('hsp1m_')
const part = k => k.startsWith('hsp1p_')
const sample = (revision, data = '') => ({
  schema: 3, revision, updatedAt: 1740000000000 + revision,
  profile: { language: 'ru', hero: 'Хранительница Таверны ★', relics: ['cup'] },
  active: { deck: [{id:'sprint',gold:true}], enemies: [{ hp: 4 }], data },
  best: { day: 123, week: 899, all: 3210 },
  privateKey: randomBytes(32).toString('base64url'),
  outbox: [{ run: '🎴', hero: 'chrono', score: 99 }]
})

test('Обычный браузер, старый SDK и пустое хранилище', async () => {
  delete globalThis.Telegram
  assert.equal(hasCloud(), false)
  assert.equal(await readCloud(), null)
  assert.equal(await writeCloud(sample(1)), false)
  mock()
  assert.equal(hasCloud(), true)
  assert.equal(await readCloud(), null)
  Telegram.WebApp.initData = ''
  assert.equal(hasCloud(), false)
  Telegram.WebApp.initData = 'test'
  Telegram.WebApp.isVersionAtLeast = () => false
  assert.equal(hasCloud(), false)
})

test('Снимок полной учётной записи, кириллица, обратимость gzip и повторная запись', async () => {
  const { values, writes } = mock()
  const data = sample(10, 'Божественный щит ⚡️'.repeat(2500))
  const expected = structuredClone(data)
  const pending = writeCloud(data)
  data.profile.hero = 'Второй ход'
  assert.equal(await pending, true)
  assert.deepEqual(await readCloud(), expected)
  assert.ok(manifest(writes.at(-1)))
  assert.equal(JSON.parse(values.get(writes.at(-1))).codec, 'gzip')
  const count = writes.length
  await writeCloud(expected)
  assert.equal(writes.length, count)
})

test('Сотни килобайт без gzip, много частей и пакетные чтения', async () => {
  const { writes, values } = mock()
  const old = globalThis.CompressionStream
  try {
    globalThis.CompressionStream = undefined
    const account = sample(2, randomBytes(112000).toString('hex'))
    await writeCloud(account)
    assert.ok(writes.filter(part).length > 24)
    assert.equal(JSON.parse(values.get(writes.at(-1))).codec, 'raw')
    assert.deepEqual(await readCloud(), account)
    await assert.rejects(writeCloud(sample(3, 'a'.repeat(650000))), { code: 'CLOUD_LIMIT' })
    assert.deepEqual(await readCloud(), account)
  } finally { globalThis.CompressionStream = old }
})

test('Прерывание записи не повреждает последнее опубликованное сохранение', async () => {
  const { faults, values } = mock()
  const first = sample(1)
  await writeCloud(first)
  faults.setItem = ([key]) => key.endsWith('_1') ? 'error' : null
  await assert.rejects(writeCloud(sample(2, randomBytes(14000).toString('hex'))), err =>
    err.code === 'CLOUD_IO' && !err.message.includes('secret-in-transport'))
  assert.deepEqual(await readCloud(), first)
  faults.setItem = ([key]) => manifest(key) ? 'false' : null
  await assert.rejects(writeCloud(sample(3)), { code: 'CLOUD_IO' })
  assert.deepEqual(await readCloud(), first)
  assert.equal([...values.keys()].filter(manifest).length, 1)
  delete faults.setItem
  const next = sample(4)
  await writeCloud(next)
  assert.deepEqual(await readCloud(), next)
})

test('Потерянный ответ после публикации не удаляет уже записанные данные', async () => {
  const { faults } = mock()
  const data = sample(1)
  faults.setItem = ([key]) => manifest(key) ? 'ack' : null
  await assert.rejects(writeCloud(data), { code: 'CLOUD_IO' })
  assert.deepEqual(await readCloud(), data)
  delete faults.setItem
  assert.equal(await writeCloud(data), true)
})

test('Повреждение или пропажа части возвращает предыдущую целостную версию', async () => {
  const { values, writes } = mock()
  const first = sample(1), next = sample(2)
  await writeCloud(first)
  await writeCloud(next)
  const newestPart = writes.filter(part).at(-1)
  const original = values.get(newestPart)
  values.set(newestPart, 'X' + original.slice(1))
  assert.deepEqual(await readCloud(), first)
  values.delete(newestPart)
  assert.deepEqual(await readCloud(), first)
  values.delete(writes.filter(part)[0])
  await assert.rejects(readCloud(), { code: 'CLOUD_DATA' })
  assert.equal(await writeCloud(next), true)
  assert.deepEqual(await readCloud(), next)
})

test('Версия имеет приоритет над часами. Параллельные устройства не теряют свежие данные', async () => {
  const { faults } = mock()
  const other = await import('../docs/js/cloud.mjs?another-device')
  const first = sample(20), newer = sample(21)
  first.updatedAt += 86400000
  let staged
  const signal = new Promise(resolve => { staged = resolve })
  faults.setItem = ([key]) => {
    if (part(key)) { delete faults.setItem; staged(); return 'delay' }
  }
  const previous = writeCloud(first)
  await signal
  await other.writeCloud(newer)
  await assert.rejects(previous, { code: 'CLOUD_STALE' })
  await assert.rejects(writeCloud(first), { code: 'CLOUD_STALE' })
  assert.deepEqual(await readCloud(), newer)
  const later = { ...newer, updatedAt: newer.updatedAt + 1, best: { all: 10000 } }
  await writeCloud(later)
  await assert.rejects(writeCloud(newer), { code: 'CLOUD_STALE' })
  assert.deepEqual(await other.readCloud(), later)
})

test('Публикации в обратном порядке и одинаковые метки времени дают единый результат', async () => {
  const { faults } = mock()
  const other = await import('../docs/js/cloud.mjs?second-device')
  const a = sample(100), b = sample(101)
  let staged
  const signal = new Promise(resolve => { staged = resolve })
  faults.setItem = ([key]) => {
    if (manifest(key)) { delete faults.setItem; staged(); return 'delay' }
  }
  const slow = writeCloud(a)
  await signal
  await other.writeCloud(b)
  await assert.rejects(slow, { code: 'CLOUD_STALE' })
  assert.deepEqual(await readCloud(), b)
  const left = sample(102), right = sample(102)
  const completion = await Promise.allSettled([writeCloud(left), other.writeCloud(right)])
  assert.ok(completion.some(x => x.status === 'fulfilled'))
  assert.deepEqual(await readCloud(), await other.readCloud())
})

test('Уборка затрагивает только устаревшие ключи игры и не превышает лимит Telegram', async () => {
  const { values, removed } = mock()
  const orphan = 'hsp1p_1-' + '0'.repeat(24) + '_4'
  const staging = 'hsp1p_' + Date.now().toString(36) + '-' + '0'.repeat(24) + '_5'
  values.set('external_bot_settings', '1')
  values.set(orphan, 'unfinished')
  values.set(staging, 'in progress')
  for (let i=0; i<10; i++) await writeCloud(sample(i))
  assert.ok(removed.includes(orphan))
  assert.ok(!removed.includes(staging))
  assert.ok(values.has('external_bot_settings'))
  assert.equal([...values.keys()].filter(manifest).length, 3)
  const last = await readCloud()
  while (values.size < 1024) values.set('foreign_' + values.size, 'data')
  await assert.rejects(writeCloud(sample(99)), {code:'CLOUD_LIMIT'})
  assert.deepEqual(await readCloud(), last)
})

test('Повтор запроса, отказ транспорта и некорректный снимок', async () => {
  const { faults } = mock()
  let calls = 0
  faults.getKeys = () => !calls++ ? 'error' : null
  assert.equal(await readCloud(), null)
  assert.equal(calls, 2)
  faults.getKeys = () => 'error'
  await assert.rejects(readCloud(), {code:'CLOUD_IO'})
  await assert.rejects(writeCloud({ revision:-1, updatedAt:0 }), {code:'CLOUD_DATA'})
  const cycle = sample(1)
  cycle.some = cycle
  await assert.rejects(writeCloud(cycle), {code:'CLOUD_DATA'})
})

test('Потерянный callback не блокирует очередь записи', { timeout: 8500 }, async () => {
  const { faults } = mock()
  let lost = 0
  faults.getKeys = () => ++lost === 1 ? 'lost' : null
  const older = sample(10), newer = sample(11)
  const pending = [writeCloud(older), writeCloud(newer)]
  assert.deepEqual(await Promise.all(pending), [true, true])
  assert.deepEqual(await readCloud(), newer)
})

test('Устаревший браузер не подменяет gzip-снимок более старой копией', async () => {
  mock()
  await writeCloud(sample(10))
  const next = sample(11, 'Таверна'.repeat(5000))
  await writeCloud(next)
  const old = globalThis.DecompressionStream
  try {
    globalThis.DecompressionStream = undefined
    await assert.rejects(readCloud(), { code: 'CLOUD_CODEC' })
  } finally { globalThis.DecompressionStream = old }
  assert.deepEqual(await readCloud(), next)
})

test('Включение и отключение вибрации передаётся через Telegram CloudStorage',async()=>{
 mock()
 for(const [revision,haptics] of [[1,false],[2,true]]){
  const account={revision,updatedAt:1700000000000+revision,profile:{haptics,powerSaving:!haptics}}
  assert(await writeCloud(account))
  assert.deepEqual((await readCloud()).profile,account.profile)
 }
})

test('v5.3 · сброс старой очереди и поколений Telegram, настройки и новый поход сохраняются',async t=>{
  const {values}=mock()
  const app=globalThis.Telegram.WebApp
  app.initDataUnsafe={user:{id:771,first_name:'Игрок'}}
  const key='spire.game.v2.tg.771'
  const files=new Map()
  const events={addEventListener(){}}
  for(const [id,value] of Object.entries({
    window:{...events,Telegram:globalThis.Telegram},document:events,
    localStorage:{getItem:k=>files.get(k),setItem:(k,v)=>files.set(k,v),removeItem:k=>files.delete(k)}
  })){
    const prev=Object.getOwnPropertyDescriptor(globalThis,id)
    Object.defineProperty(globalThis,id,{configurable:true,value})
    t.after(()=>{if(prev)Object.defineProperty(globalThis,id,prev);else delete globalThis[id]})
  }
  const load=async tag=>{
    const client=await import('../docs/js/client.mjs?release='+tag)
    client.board.canSubmit=true
    const submissions=[]
    client.board.submit=async(k,entry)=>submissions.push(entry)
    await client.restore(msg=>assert.fail(msg),()=>{})
    assert.deepEqual(submissions,[])
    for(let i=0;i<100&&client.syncLabel()!=='Сохранено в Telegram';i++)
      await new Promise(resolve=>setTimeout(resolve,10))
    assert.equal(client.syncLabel(),'Сохранено в Telegram')
    return client
  }
  const old={version:2,epoch:'v4.0-clean',revision:90,updatedAt:Date.now(),playerKey:'0'.repeat(64),
    profile:{name:'Бывший',powerSaving:true,haptics:false,wins:13,ascension:5,streak:3,unlocks:['dragon'],
      achievements:['peak'],reachedBoss:true},history:[{floor:45}],unlocked:['peak'],
    run:{deck:[{id:'strike'}]},queue:[{runId:'old'}]}
  const seedLocal=rev=>{
    files.set(key,JSON.stringify({...old,revision:rev}))
    files.set(key+'.backup',files.get(key))
  }
  await writeCloud({...old,revision:89})
  await writeCloud(old)
  const obsolete=[...values.keys()]
  values.set('other_bot_key','untouched')
  seedLocal(80)
  const clean=await load('reset')
  const saved=await readCloud()
  assert.equal(saved.epoch,'v5.3-clean')
  assert.notEqual(saved.playerKey,old.playerKey)
  assert.equal(saved.profile.powerSaving,true)
  assert.equal(saved.profile.haptics,false)
  assert.equal(saved.profile.name,'Странник')
  assert.equal(saved.profile.named,false)
  assert.equal(saved.profile.reachedBoss,false)
  for(const k of ['wins','streak','ascension'])assert.equal(saved.profile[k],0)
  for(const k of ['queue','history','unlocked'])assert.deepEqual(saved[k],[])
  assert.deepEqual(saved.profile.achievements,[])
  assert.deepEqual(saved.profile.unlocks,[])
  assert.equal(saved.run,null)
  assert.deepEqual(JSON.parse(files.get(key)),saved)
  assert(!files.has(key+'.backup'))
  assert(!obsolete.some(k=>values.has(k)))
  assert.equal(values.get('other_bot_key'),'untouched')
  clean.account.profile.haptics=true
  clean.account.profile.powerSaving=false
  clean.account.run={deck:[{id:'guard'}],runId:'fresh'}
  assert(clean.setHeroName('Золотой ворон'))
  for(let i=0;i<100&&clean.syncLabel()!=='Сохранено в Telegram';i++)
    await new Promise(resolve=>setTimeout(resolve,10))
  assert.equal(clean.syncLabel(),'Сохранено в Telegram')
  for(const mode of ['reload','second-device']){
    if(mode==='second-device')seedLocal(999)
    const {account}=await load(mode)
    assert.equal(account.run.runId,'fresh')
    assert.equal(account.profile.name,'Золотой ворон')
    assert(account.profile.named)
    assert.equal(account.playerKey,saved.playerKey)
    assert.equal(account.profile.haptics,true)
    assert.equal(account.profile.powerSaving,false)
    assert.deepEqual(account.queue,[])
  }
})
