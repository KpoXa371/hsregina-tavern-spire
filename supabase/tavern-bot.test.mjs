import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {handleWebhook} from './functions/tavern-bot/index.ts'

const originalFetch=globalThis.fetch
const blocked=()=>assert.fail('External requests are disabled in this suite')
globalThis.fetch=blocked
test.after(()=>{globalThis.fetch=originalFetch})

const secret=randomBytes(32).toString('hex')
const apiKey=randomBytes(32).toString('hex')
const config={
  TELEGRAM_WEBHOOK_SECRET:secret,
  PUBLIC_WEBAPP_URL:'https://example.invalid/hsregina-spire/',
  TELEGRAM_BOT_USERNAME:'TavernSpireBot',
  SUPABASE_PUBLISHABLE_KEYS:JSON.stringify({default:apiKey}),
  SUPABASE_URL:'https://db.example.invalid'
}
const privateChat={id:12345,type:'private'}
const defaultUpdate={message:{chat:privateChat,text:'/start'}}
function call({text='/start',message={},env={},method='POST',headers={},body,request=blocked}={}){
  const values={...config,...env}
  const req=new Request('https://edge.example.invalid/tavern-bot',{
    method,headers:{'X-Telegram-Bot-Api-Secret-Token':secret,'content-type':'application/json',...headers},
    body:method==='GET'?undefined:body??JSON.stringify({message:{chat:privateChat,text,...message}})
  })
  return handleWebhook(req,key=>values[key],request)
}
const expectNoReply=async(response,status=200)=>{
  assert.equal(response.status,status)
  assert.equal(await response.text(),'')
}

test('Секрет обязателен, доступ проверяется до чтения тела или RPC',async()=>{
  for(const key of ['',secret.slice(1),randomBytes(32).toString('hex'),'недоступно'.replace(/./g,'!')]){
    await expectNoReply(await call({text:'/top',body:'{',headers:{'x-telegram-bot-api-secret-token':key}}),403)
  }
  await expectNoReply(await call({env:{TELEGRAM_WEBHOOK_SECRET:undefined}}),503)
  await expectNoReply(await call({method:'GET'}),405)
  await expectNoReply(await call({body:'{'}),400)
  await expectNoReply(await call({headers:{'content-length':'500000'}}),413)
})

test('Личный /start и приглашение с параметром возвращают WebAppInfo без токена',async()=>{
  for(const text of ['/start','/start invite','/start@tavernspirebot quest']){
    const response=await call({text})
    assert.equal(response.status,200)
    assert.equal(response.headers.get('cache-control'),'no-store')
    const data=await response.json()
    assert.equal(data.method,'sendMessage')
    assert.equal(data.chat_id,privateChat.id)
    assert.match(data.text,/HSRegina/)
    assert.match(data.text,/\/top/)
    assert.deepEqual(data.reply_markup.inline_keyboard,[[{
      text:'⚔️ Войти в Шпиль Таверны',web_app:{url:config.PUBLIC_WEBAPP_URL}
    }]])
    assert.ok(!JSON.stringify(data).includes(secret))
  }
})

test('Ошибки настройки HTTPS не создают небезопасную кнопку',async()=>{
  for(const url of ['',undefined,'http://example.invalid','https://user@example.invalid/path','javascript:void(0)']){
    await expectNoReply(await call({env:{PUBLIC_WEBAPP_URL:url}}),503)
  }
})

test('Чужие команды, каналы, правки и другие боты игнорируются',async()=>{
  for(const text of ['/top@another_bot','/start123','/top-secret','слова /top','/help']){
    await expectNoReply(await call({text}))
  }
  await expectNoReply(await call({message:{from:{is_bot:true}}}))
  await expectNoReply(await call({message:{chat:{id:123,type:'channel'}}}))
  await expectNoReply(await call({body:JSON.stringify({edited_message:defaultUpdate.message})}))
  await expectNoReply(await call({body:JSON.stringify({message:{chat:privateChat}})}))
})

test('Группа получает ссылку на личный чат и сохраняет ветку форума',async()=>{
  const data=await (await call({message:{chat:{id:-234,type:'supergroup'},is_topic_message:true,message_thread_id:23}})).json()
  assert.equal(data.chat_id,-234)
  assert.equal(data.message_thread_id,23)
  const button=data.reply_markup.inline_keyboard[0][0]
  assert.equal(button.url,'https://t.me/TavernSpireBot?start=spire')
  assert.equal(button.web_app,undefined)
  const unnamed=await (await call({message:{chat:{id:-221,type:'group'}},env:{TELEGRAM_BOT_USERNAME:''}})).json()
  assert.ok(!unnamed.reply_markup)
  assert.match(unnamed.text,/личном чате/)
})

test('Топ-10 из публичного RPC по дате сервера, экранирование и отсутствие приватных данных',async()=>{
  const items=Array.from({length:18},(_,i)=>({name:'Турист_'+(i+1),score:200-i}))
  items[0]={name:'<a>\n&\u202Eлидер',score:420,crown:true,peak:true,token:secret}
  items[1]={name:'@private_name',score:419}
  let captured
  const request=async(url,options)=>{
    captured={url,options}
    return Response.json({date:'2026-12-26',items})
  }
  const response=await call({text:'/top@TavernSpireBot',request})
  const data=await response.json()
  assert.equal(captured.url,config.SUPABASE_URL+'/rest/v1/rpc/get_leaderboard')
  assert.equal(captured.options.method,'POST')
  assert.equal(captured.options.headers.apikey,apiKey)
  assert.equal(captured.options.redirect,'error')
  assert.deepEqual(JSON.parse(captured.options.body),{p_period:'day'})
  assert.equal(captured.options.headers.Authorization,undefined)
  assert.equal(data.parse_mode,'HTML')
  assert.match(data.text,/26\.12\.2026/)
  assert.match(data.text,/1\. Странник 👑 🔥 XV — <b>420<\/b>/)
  assert.match(data.text,/10\. Турист_10/)
  assert.doesNotMatch(data.text,/Турист_11|private_name|лидер|<a>/)
  assert.ok(!JSON.stringify(data).includes(secret))
  assert.ok(!JSON.stringify(data).includes(apiKey))
})

test('Пустой рейтинг и старые ключи anon',async()=>{
  let publicKey
  const request=async(_url,options)=>{
    publicKey=options.headers.apikey
    return Response.json({date:'2026-12-26',items:[]})
  }
  const result=await (await call({text:'/top',env:{SUPABASE_PUBLISHABLE_KEYS:undefined,SUPABASE_ANON_KEY:apiKey},request})).json()
  assert.equal(publicKey,apiKey)
  assert.match(result.text,/Первое место свободно/)
})

test('Отказ Supabase не раскрывает деталей и не вызывает цикл повторов Telegram',async()=>{
  for(const request of [
    async()=>{throw new Error(secret)},
    async()=>new Response(secret,{status:503}),
    async()=>Response.json({}),
    async()=>Response.json({date:'2026-12-26',items:[{score:-5}]})
  ]){
    const response=await call({text:'/top',request})
    assert.equal(response.status,200)
    const data=await response.json()
    assert.match(data.text,/временно недоступен/)
    assert.ok(!JSON.stringify(data).includes(secret))
  }
})
