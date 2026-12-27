// HSRegina · Telegram webhook on Supabase Edge Runtime
import { timingSafeEqual } from "node:crypto"

type Env = (key: string) => string | undefined
type Entry = { name?: unknown; score?: unknown; crown?: unknown; peak?: unknown; verified?: unknown }
type Message = {
  text?: unknown
  from?: { is_bot?: boolean }
  chat?: { id?: number; type?: string }
  message_thread_id?: number
  is_topic_message?: boolean
}

const noCache = { "cache-control": "no-store" }
const empty = (status = 200) => new Response(null, { status, headers: noCache })
const encoder = new TextEncoder()
const escapeHTML = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")

function validSecret(req: Request, expected: string): boolean {
  const given = req.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? ""
  if (!/^[A-Za-z0-9_-]{32,256}$/.test(given) || given.length !== expected.length) return false
  return timingSafeEqual(encoder.encode(given), encoder.encode(expected))
}

function publicKey(env: Env): string {
  const keys = env("SUPABASE_PUBLISHABLE_KEYS")
  if (keys) {
    try {
      const current = JSON.parse(keys)?.default
      if (typeof current === "string" && current.trim()) return current.trim()
    } catch { /* Older projects can still use the injected anon key. */ }
  }
  return env("SUPABASE_ANON_KEY")?.trim() ?? ""
}

async function leaderboard(env: Env, request: typeof fetch): Promise<string> {
  const base = new URL(env("SUPABASE_URL") ?? "")
  const apiKey = publicKey(env)
  if (base.protocol !== "https:" || !apiKey) throw new Error("Missing database configuration")
  const response = await request(base.origin + "/rest/v1/rpc/get_leaderboard", {
    method: "POST",
    headers: { apikey: apiKey, "content-type": "application/json" },
    body: JSON.stringify({ p_period: "day" }),
    redirect: "error",
    signal: AbortSignal.timeout(4000)
  })
  if (!response.ok) throw new Error("Unable to load public leaderboard")
  const board = await response.json()
  if (!Array.isArray(board?.items) || typeof board.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(board.date)) {
    throw new Error("Unexpected leaderboard response")
  }
  const lines = board.items.slice(0, 10).map((entry: Entry, i: number) => {
    if (typeof entry?.score !== "number" || !Number.isSafeInteger(entry.score) || entry.score < 0) {
      throw new Error("Unexpected score")
    }
    // Старая или повреждённая строка RPC не должна создать упоминание Telegram.
    const name = typeof entry.name === "string" ? entry.name : ""
    const label = escapeHTML(name.length >= 2 && name.length <= 24
      && !/[^A-Za-zА-Яа-яЁё0-9_ -]/.test(name) && /[A-Za-zА-Яа-яЁё0-9]/.test(name)
      && !/http/i.test(name) ? name : "Странник")
    return (i + 1) + ". " + label + (entry.verified === false ? " · гость" : "") + (entry.crown === true ? " 👑" : "") + (entry.peak === true ? " 🔥 XV" : "") + " — <b>" + entry.score + "</b>"
  })
  return [
    "🏆 <b>Топ-10 дня · HSRegina</b>",
    board.date.split("-").reverse().join(".") + " · МСК",
    "",
    ...(lines.length ? lines : ["Первое место свободно! Завершите Забег дня, чтобы открыть таблицу."]),
    "",
    "Новый забег откроется в полночь по Москве."
  ].join("\n")
}

const welcome = [
  "⚔️ <b>Шпиль Таверны · HSRegina</b>",
  "",
  "Заходи, у очага ещё есть место! Выбирай героя, собирай золотые триплеты и открой для каждого героя все 15 уровней Возвышения.",
  "",
  "💎 Говорят, три осколка открывают дверь за последним боссом.",
  "🏆 В Забеге дня у всех один маршрут. Смотри лучшие результаты по команде /top."
].join("\n")

// Telegram принимает вызов sendMessage в теле ответа на webhook.
// Токен бота при обработке команд не нужен, повторного запроса к Bot API нет.
export async function handleWebhook(req: Request, env: Env, request: typeof fetch): Promise<Response> {
  if (req.method !== "POST") return empty(405)
  const secret = env("TELEGRAM_WEBHOOK_SECRET")?.trim() ?? ""
  if (!/^[A-Za-z0-9_-]{32,256}$/.test(secret)) return empty(503)
  if (!validSecret(req, secret)) return empty(403)
  if (Number(req.headers.get("content-length")) > 256 * 1024) return empty(413)
  let message: Message | undefined
  try { message = (await req.json())?.message }
  catch { return empty(400) }
  if (!message || message.from?.is_bot || typeof message.text !== "string") return empty()
  const chat = message.chat
  if (!chat || !Number.isSafeInteger(chat.id) || !chat.id || !["private", "group", "supergroup"].includes(chat.type ?? "")) return empty()
  const match = /^\/(start|top)(?:@([A-Za-z0-9_]{5,32}))?(?=\s|$)/i.exec(message.text)
  if (!match) return empty()
  const target = env("TELEGRAM_BOT_USERNAME")?.trim().replace(/^@/, "") ?? ""
  const username = /^[A-Za-z0-9_]{5,32}$/.test(target) ? target : ""
  if (match[2] && match[2].toLowerCase() !== username.toLowerCase()) return empty()
  const start = match[1].toLowerCase() === "start"
  const direct = chat.type === "private"
  let text = welcome
  let button
  if (direct) {
    try {
      const url = new URL(env("PUBLIC_WEBAPP_URL") ?? "")
      if (url.protocol !== "https:" || url.username || url.password) return empty(503)
      button = { text: "⚔️ Войти в Шпиль Таверны", web_app: { url: url.href } }
    } catch { return empty(503) }
  } else if (username) {
    button = { text: "⚔️ Открыть бота", url: "https://t.me/" + username + "?start=spire" }
  } else if (start) {
    text += "\n\nНапиши мне /start в личном чате, чтобы войти в игру."
  }
  if (!start) {
    try { text = await leaderboard(env, request) }
    catch { text = "Рейтинг HSRegina временно недоступен. Попробуйте /top чуть позже." }
  }
  return Response.json({
    method: "sendMessage",
    chat_id: chat.id,
    ...(message.is_topic_message && Number.isSafeInteger(message.message_thread_id)
      ? { message_thread_id: message.message_thread_id } : {}),
    text,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...(button ? { reply_markup: { inline_keyboard: [[button]] } } : {})
  }, { headers: noCache })
}

if (typeof Deno !== "undefined") {
  Deno.serve((req: Request) => handleWebhook(req, key => Deno.env.get(key), fetch))
}
