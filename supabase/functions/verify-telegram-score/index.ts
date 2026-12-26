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
  const maxBytes = 24576
  if (!request.body || Number(request.headers.get("content-length")) > maxBytes) return null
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
    return result && typeof result === "object" && !Array.isArray(result) ? result : null
  } catch {
    return null
  } finally {
    reader.releaseLock()
  }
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
  const username = typeof user.username === "string" && /^[A-Za-z0-9_]{1,32}$/.test(user.username)
    ? user.username : null
  // Отделяем имя от username, в том числе для латинских имён.
  const first = typeof user.first_name === "string"
    ? user.first_name.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}<>]/gu,"").replace(/\s+/g," ").trim() : ""
  return {key,username:username ?? (first ? ":" + [...first].slice(0,40).join("") : null)}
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
    const identity = await telegramIdentity(requestBody.initData, botToken)
    if (!identity) return error(401, "Подпись Telegram неверна или истекла. Откройте игру через бота заново.")

    const {p_run, p_period} = requestBody
    const submitting = p_run !== undefined
    if (submitting && (p_period !== undefined || !p_run || typeof p_run !== "object" || Array.isArray(p_run)))
      return error(400,"Некорректный результат забега.")
    if (!submitting && (typeof p_period !== "string" || !["day","week","all"].includes(p_period)))
      return error(400,"Неизвестный период рейтинга.")
    // Идентификатор и ник берём исключительно из подписанной строки запуска.
    const params = submitting
      ? {p_player_key:identity.key, p_username:identity.username, p_run}
      : {p_player_key:identity.key, p_period}
    const procedure = submitting ? "submit_telegram_score" : "get_telegram_leaderboard"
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
