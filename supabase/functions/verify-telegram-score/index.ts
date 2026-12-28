// Supabase Edge Function. Проверка Telegram заменяет JWT пользователя.
// Развёртывание: supabase functions deploy verify-telegram-score --no-verify-jwt
// Секрет TELEGRAM_BOT_TOKEN задаётся на сервере через Edge Functions → Secrets.
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
const utf8 = new TextEncoder()
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff"
}

function respond(status: number, data: unknown): Response {
  return Response.json(data, {status, headers: cors})
}

function error(status: number, message: string): Response {
  return respond(status, {code: "PT" + status, message, error: message})
}

async function bodyOf(request: Request): Promise<Record<string, unknown> | null> {
  const maxBytes = 256 * 1024
  const declared = Number(request.headers.get("content-length"))
  if (!request.body || declared > maxBytes) return null
  const reader = request.body.getReader()
  const decoder = new TextDecoder("utf-8", {fatal:true})
  let bytes = 0, text = ""
  try {
    while (true) {
      const {done,value} = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBytes) {
        await reader.cancel()
        return null
      }
      text += decoder.decode(value, {stream:true})
    }
    const result = JSON.parse(text + decoder.decode())
    if (result?.action !== "save_account" && (bytes > 24 * 1024 || declared > 24 * 1024)) return null
    return result && typeof result === "object" && !Array.isArray(result) ? result : null
  } catch {
    return null
  } finally {
    reader.releaseLock()
  }
}

function validNumber(n: unknown, limit = Number.MAX_SAFE_INTEGER): boolean {
  return typeof n === "number" && Number.isSafeInteger(n) && n >= 0 && n <= limit
}

// Подпись и идентификаторы Telegram не входят в игровой снимок даже во вложенных записях.
function privateFields(data: object, snapshot = false): boolean {
  const json = JSON.stringify(data)
  return (snapshot && json.includes("@")) ||
    /"(?:initData(?:Unsafe)?|(?:telegram|tg)(?:_?id)?|(?:(?:telegram|tg)_?)?user(?:_?id|name)?|(?:first|last)_?name|photo_?url|(?:legacy|tg)?player_?key|_baseRevision|_baseUpdatedAt|__proto__)":/i.test(json)
}

async function telegramIdentity(raw: string, token: string) {
  if (!raw || raw.length > 16384) return null
  const fields = new URLSearchParams(raw)
  const keys = [...fields.keys()]
  if (keys.length > 50 || new Set(keys).size !== keys.length) return null
  const signature = fields.get("hash") ?? ""
  if (!/^[a-f0-9]{64}$/.test(signature)) return null
  fields.delete("hash")
  fields.sort()
  const checkString = [...fields].map(([key,value]) => key + "=" + value).join("\n")
  const algorithm = {name:"HMAC",hash:"SHA-256"}
  const secret = await crypto.subtle.importKey("raw", utf8.encode("WebAppData"), algorithm, false, ["sign"])
  const hmac = await crypto.subtle.sign("HMAC", secret, utf8.encode(token))
  const verificationKey = await crypto.subtle.importKey("raw",hmac,algorithm,false,["verify"])
  const expected = Uint8Array.from(signature.match(/../g)!, pair => parseInt(pair,16))
  if (!await crypto.subtle.verify("HMAC", verificationKey, expected, utf8.encode(checkString))) return null
  const timestamp = Number(fields.get("auth_date"))
  const age = Math.floor(Date.now()/1000) - timestamp
  if (!Number.isSafeInteger(timestamp) || age < -60 || age > 86400) return null
  let user
  try {
    user = JSON.parse(fields.get("user") ?? "")
  } catch {
    return null
  }
  if (!Number.isSafeInteger(user?.id) || user.id <= 0) return null
  const digest = await crypto.subtle.digest("SHA-256", utf8.encode("HSRegina/telegram/v1/" + user.id))
  const key = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,"0")).join("")
  return key
}

function serverKey(): string {
  const configured = Deno.env.get("SUPABASE_SECRET_KEYS")
  if (configured) {
    const keys = JSON.parse(configured)
    if (typeof keys.default === "string" && keys.default) return keys.default
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
}

Deno.serve(async (request: Request): Promise<Response> => {
  if (request.method === "OPTIONS") return new Response(null, {status:204,headers:cors})
  if (request.method !== "POST") return error(405, "Допускается только POST.")
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json")
    return error(415, "Ожидается JSON.")
  try {
    const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN")?.trim()
    const base = Deno.env.get("SUPABASE_URL")
    const key = serverKey()
    if (!botToken || !base || !key) return error(503, "Проверка Telegram не настроена.")
    const requestBody = await bodyOf(request)
    if (!requestBody || typeof requestBody.initData !== "string")
      return error(400, "Не удалось прочитать данные запуска.")
    const playerKey = await telegramIdentity(requestBody.initData, botToken)
    if (!playerKey) return error(401, "Подпись Telegram неверна или истекла. Откройте игру через бота заново.")

    const {p_run, p_period, action, legacyPlayerKey = null} = requestBody
    const submitting = p_run !== undefined
    const params: Record<string,unknown> = {p_player_key:playerKey}
    let procedure: string
    if (action !== undefined) {
      if (submitting || p_period !== undefined || (action !== "load_account" && action !== "save_account"))
        return error(400,"Неизвестное действие с аккаунтом.")
      if (legacyPlayerKey !== null && (typeof legacyPlayerKey !== "string" || !/^[0-9a-f]{64}$/.test(legacyPlayerKey)))
        return error(400,"Некорректный ключ прежнего профиля.")
      params.p_legacy_key = legacyPlayerKey
      procedure = action === "load_account" ? "load_telegram_account" : "save_telegram_account"
      if (action === "save_account") {
        const {revision, updatedAt, epoch, payload, baseRevision, baseUpdatedAt} = requestBody
        const compare = baseRevision !== undefined || baseUpdatedAt !== undefined
        if (!validNumber(revision,2147483647) || !validNumber(updatedAt) || epoch !== "v5.3-clean" ||
            (compare && (!validNumber(baseRevision,2147483647) || !validNumber(baseUpdatedAt))) ||
            !payload || typeof payload !== "object" || Array.isArray(payload) || privateFields(payload,true))
          return error(400,"Некорректное сохранение.")
        params.p_epoch = epoch
        params.p_revision = revision
        params.p_updated_at = updatedAt
        params.p_payload = compare ? {...payload,_baseRevision:baseRevision,_baseUpdatedAt:baseUpdatedAt} : payload
      }
    } else if (submitting) {
      if (p_period !== undefined || !p_run || typeof p_run !== "object" || Array.isArray(p_run) || privateFields(p_run))
        return error(400,"Некорректный результат забега.")
      procedure = "submit_telegram_score"
      params.p_username = null
      params.p_run = p_run
    } else {
      if (typeof p_period !== "string" || !["day","week","all","endless"].includes(p_period))
        return error(400,"Неизвестный период рейтинга.")
      procedure = "get_telegram_leaderboard"
      params.p_period = p_period
    }
    const headers: Record<string,string> = {"Content-Type":"application/json", apikey:key}
    if (!key.startsWith("sb_secret_")) headers.Authorization = "Bearer " + key
    const result = await fetch(new URL("/rest/v1/rpc/" + procedure,base), {
      method:"POST", headers, body:JSON.stringify(params), redirect:"error", signal:AbortSignal.timeout(8000)
    })
    if (result.ok) return respond(200, await result.json())
    const problem = await result.json().catch(() => null)
    if ([400,403,409,429].includes(result.status) && problem?.code === "PT" + result.status)
      return error(result.status,problem.message)
    return error(503, "Рейтинг временно недоступен.")
  } catch {
    return error(503,"Не удалось связаться с рейтингом. Попробуйте позже.")
  }
})
