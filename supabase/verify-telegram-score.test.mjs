// Из корня проекта запустить node --experimental-strip-types --test supabase/verify-telegram-score.test.mjs
// Тесты не используют секреты окружения и не отправляют запросы в Telegram или Supabase.
import assert from 'node:assert/strict'
import { createHash, createHmac, randomBytes } from 'node:crypto'
import { test, after, beforeEach } from 'node:test'

const config = {
  TELEGRAM_BOT_TOKEN: randomBytes(32).toString('hex'),
  SUPABASE_URL: 'https://example.test',
  SUPABASE_SERVICE_ROLE_KEY: randomBytes(32).toString('hex')
}
const previousDeno = globalThis.Deno
const previousFetch = globalThis.fetch
const calls = []
let handler

globalThis.Deno = {
  serve: callback => { handler = callback },
  env: { get: key => config[key] }
}

beforeEach(() => {
  calls.length = 0
  delete config.SUPABASE_SECRET_KEYS
  globalThis.fetch = async (url, options) => {
    assert.equal(url.host, 'example.test')
    assert.equal(options.method, 'POST')
    assert.equal(options.redirect, 'error')
    calls.push({url: url.pathname, params: JSON.parse(options.body), headers: options.headers})
    return Response.json({ok:true})
  }
})

after(() => {
  if (previousDeno === undefined) delete globalThis.Deno
  else globalThis.Deno = previousDeno
  globalThis.fetch = previousFetch
})

await import('./functions/verify-telegram-score/index.ts')

function signed(age = 0, id = 42, username = 'HSRegina', first_name) {
  const params = new URLSearchParams({
    signature: 'test_ABC',
    auth_date: String(Math.floor(Date.now()/1000)-age),
    user: JSON.stringify({id, username, first_name}),
    query_id: 'ABC+/==',
    chat_type: 'private'
  })
  params.sort()
  const check = [...params].map(([key,value]) => key + '=' + value).join('\n')
  const secret = createHmac('sha256','WebAppData').update(config.TELEGRAM_BOT_TOKEN).digest()
  params.set('hash',createHmac('sha256',secret).update(check).digest('hex'))
  return params.toString()
}

const post = data => handler(new Request('https://example.test', {
  method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
}))

test('Подпись Telegram обязательна. Подмена полей, дубли и устаревшие данные запрещены', async () => {
  const raw = signed()
  for (const initData of [
    raw.replace('%3A42', '%3A99'), raw + '&hash=0', raw + '&user=bad', signed(86401),
    signed(-120), signed(0,0), signed(0,-1), signed(0,'n/a'), ''
  ]) {
    assert.equal((await post({initData,p_run:{}})).status,401)
  }
  assert.equal(calls.length,0)
})

test('Подпись Telegram определяет ключ игрока. Рейтинг получает только игровое имя из результата', async () => {
  const initData = signed()
  const payload = {initData,p_run:{hero:'pack',score:100,displayName:'Ёж-23'},p_player_key:'spoof',p_username:'spoof',telegram_id:1}
  assert.equal((await post(payload)).status,200)
  assert.equal(calls[0].url,'/rest/v1/rpc/submit_telegram_score')
  assert.equal(calls[0].params.p_username,null)
  assert.equal(calls[0].params.p_player_key,createHash('sha256').update('HSRegina/telegram/v1/42').digest('hex'))
  assert.match(calls[0].params.p_player_key,/^[a-f0-9]{64}$/)
  assert.deepEqual(calls[0].params.p_run,payload.p_run)
  assert.equal(calls[0].headers.Authorization,'Bearer ' + config.SUPABASE_SERVICE_ROLE_KEY)
  assert.equal(calls[0].params.initData,undefined)
  assert.equal((await post({initData:signed(0,42,''),p_period:'week'})).status,200)
  assert.equal(calls[1].url,'/rest/v1/rpc/get_telegram_leaderboard')
  assert.equal(calls[1].params.p_player_key,calls[0].params.p_player_key)
  assert.equal((await post({initData:signed(0,43,''),p_run:{}})).status,200)
  assert.notEqual(calls[2].params.p_player_key,calls[0].params.p_player_key)
  assert.equal(calls[2].params.p_username,null)
})

test('Сборка забега доходит до SQL и возвращается с результатом каждого рейтинга', async () => {
  const initData = signed()
  const loadout = {build:'broadside',deckSize:18,cards:[{id:'paidShot',gold:true,triplet:false}],relics:['brassFuse']}
  const p_run = {hero:'pirate',score:420,loadout}
  assert.equal((await post({initData,p_run})).status,200)
  assert.deepEqual(calls[0].params.p_run.loadout,loadout)
  const items = [{...p_run,name:'Рыцарь'},{hero:'keeper',score:140,loadout:null}]
  globalThis.fetch = async (url,{body}) => {
    assert.equal(url.pathname,'/rest/v1/rpc/get_telegram_leaderboard')
    return Response.json({period:JSON.parse(body).p_period,items})
  }
  for(const p_period of ['day','week','all']){
    const result = await post({initData,p_period})
    assert.equal(result.status,200)
    assert.deepEqual(await result.json(),{period:p_period,items})
  }
  globalThis.fetch = async () => Response.json({code:'PT400',message:'Некорректная сборка.'},{status:400})
  const bad = await post({initData,p_run:{...p_run,loadout:{...loadout,cards:[null]}}})
  assert.equal(bad.status,400)
  assert.equal((await bad.json()).code,'PT400')
})

test('Результат Вождя сохраняет героя, титул, ветку и Ракушку при передаче в RPC', async () => {
  const p_run = {hero:'murloc',score:420,loadout:{title:'surf',build:'handbuff',deckSize:10,cards:[],relics:['conch']}}
  assert.equal((await post({initData:signed(),p_run})).status,200)
  assert.equal(calls[0].url,'/rest/v1/rpc/submit_telegram_score')
  assert.deepEqual(calls[0].params.p_run,p_run)
})

test('Новый серверный ключ не передаётся в Bearer или в ответе клиенту', async () => {
  const secret = 'sb_secret_' + randomBytes(32).toString('hex')
  config.SUPABASE_SECRET_KEYS = JSON.stringify({default:secret})
  const result = await post({initData:signed(),p_period:'day'})
  assert.equal(result.status,200)
  assert.equal(calls[0].headers.Authorization,undefined)
  assert.equal(calls[0].headers.apikey,secret)
  assert.equal((await result.text()).includes(secret),false)
})

test('Фильтрация неоднозначных, некорректных и слишком больших запросов', async () => {
  const initData = signed()
  for (const extra of [{p_run:{},p_period:'day'}, {p_period:'bad'}, {p_run:[]},
    {p_period:['week']}, {p_period:'week'.repeat(8000)}]) {
    assert.equal((await post({initData,...extra})).status,400)
  }
  assert.equal((await handler(new Request('https://example.test',{method:'OPTIONS'}))).status,204)
  assert.equal((await handler(new Request('https://example.test'))).status,405)
  assert.equal(calls.length,0)
})

test('Клиент видит ограничение частоты. Подробности сбоев сервера скрыты', async () => {
  const initData = signed()
  globalThis.fetch = async () => Response.json({code:'PT429',message:'rate limited'},{status:429})
  const result = await post({initData,p_run:{}})
  assert.equal(result.status,429)
  assert.equal((await result.json()).code,'PT429')
  globalThis.fetch = async () => Response.json({message:'private details'},{status:500})
  const failure = await post({initData,p_run:{}})
  assert.equal(failure.status,503)
  assert.equal((await failure.text()).includes('private details'),false)
})

test('Имя и ник Telegram не передаются в SQL даже при отсутствии displayName', async()=>{
  const key = createHash('sha256').update('HSRegina/telegram/v1/42').digest('hex')
  for(const name of ['','private_tg']){
    for(const p_run of [{},{displayName:'Лисёнок 7'}]){
      assert.equal((await post({initData:signed(0,42,name,'Личное имя'),p_run})).status,200)
      assert.deepEqual(calls.at(-1).params,{p_player_key:key,p_username:null,p_run})
    }
  }
  assert.equal((await post({initData:signed(0,42,'private_tg','Личное имя'),p_period:'day'})).status,200)
  assert.deepEqual(calls.at(-1).params,{p_player_key:key,p_period:'day'})
})
