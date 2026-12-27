// Telegram Bot API 6.9+ · https://core.telegram.org/bots/webapps#cloudstorage
// Все части принадлежат конкретной публикации. Читатель видит её только после записи
// последнего ключа-манифеста. Параллельные устройства не перезаписывают части друг друга.
const CHUNK = 4096, MAX_KEYS = 1024, MAX_PARTS = 192, MAX_RAW = 4 * 1024 * 1024
const BATCH = 24, RETRIES = 1, TIMEOUT = 2600, KEEP = 3
const STAGING_TTL = 6 * 60 * 60 * 1000
const MANIFEST = /^hsp1m_([0-9a-z]{1,11})_([0-9a-z]{1,11})_([-_A-Za-z0-9]{43})_([0-9a-z]{1,11}-[0-9a-f]{24})$/
const PART = /^hsp1p_([0-9a-z]{1,11}-[0-9a-f]{24})_[0-9]{1,3}$/
const partName = (id, index) => 'hsp1p_' + id + '_' + index
const stamp = x => Number.isSafeInteger(x) && x >= 0
const valid = o => !!o && typeof o === 'object' && !Array.isArray(o) && stamp(o.revision) && stamp(o.updatedAt)
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

function failure(code) {
  const messages = {
    CLOUD_IO: 'Облачное хранилище Telegram не ответило. Повторите попытку.',
    CLOUD_DATA: 'Не удалось прочитать сохранение из облака Telegram.',
    CLOUD_STALE: 'В облаке Telegram уже есть более свежая версия.',
    CLOUD_LIMIT: 'В облаке Telegram недостаточно места для этого сохранения.',
    CLOUD_CODEC: 'Для загрузки сохранения обновите Telegram и системный браузер.'
  }
  return Object.assign(new Error(messages[code]), { code })
}

function storage() {
  try {
    const app = globalThis.Telegram?.WebApp
    if (!app?.initData || (app.isVersionAtLeast && !app.isVersionAtLeast('6.9'))) return null
    const db = app.CloudStorage
    if (!db || !['getKeys', 'getItem', 'getItems', 'setItem', 'removeItems'].every(k => typeof db[k] === 'function')) return null
    return db
  } catch {
    return null
  }
}

export function hasCloud() {
  return !!storage()
}

// Не передаём наружу ошибки SDK или JSON.parse — в них может оказаться фрагмент данных.
async function call(db, method, ...args) {
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    try {
      return await new Promise((resolve, reject) => {
        let done = false
        const finish = (err, value) => {
          if (done) return
          done = true
          clearTimeout(timer)
          if (err || (method === 'setItem' || method === 'removeItems') && value !== true) reject(failure('CLOUD_IO'))
          else resolve(value)
        }
        const timer = setTimeout(() => finish(true), TIMEOUT)
        try { db[method](...args, finish) } catch { finish(true) }
      })
    } catch {
      if (attempt === RETRIES) throw failure('CLOUD_IO')
      await delay(120)
    }
  }
}

function b64(bytes) {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return btoa(binary)
}

async function digest(bytes) {
  if (!globalThis.crypto?.subtle) throw failure('CLOUD_CODEC')
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return b64(hash).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

async function transform(bytes, stream, limit) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader()
  const pieces = []
  let length = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      length += value.byteLength
      if (length > limit) {
        await reader.cancel()
        throw failure('CLOUD_DATA')
      }
      pieces.push(value)
    }
  } finally { reader.releaseLock() }
  const out = new Uint8Array(length)
  let offset = 0
  for (const piece of pieces) { out.set(piece, offset); offset += piece.length }
  return out
}

async function pack(raw) {
  if (raw.length > 512 && globalThis.CompressionStream && globalThis.DecompressionStream) {
    try {
      const zipped = await transform(raw, new CompressionStream('gzip'), raw.length)
      if (zipped.length < raw.length) return { codec: 'gzip', text: b64(zipped) }
    } catch { /* Несовместимый WebView может читать и писать обычный UTF-8. */ }
  }
  return { codec: 'raw', text: b64(raw) }
}

// Порядок не зависит от того, в какой последовательности Telegram применил запросы.
// При редкой ничьей между двумя устройствами одинаковый выбор обеспечивает хеш снимка.
function order(a, b) {
  return b.revision - a.revision || b.updatedAt - a.updatedAt ||
    (a.hash < b.hash ? 1 : a.hash > b.hash ? -1 : 0)
}

async function inventory(db) {
  const keys = await call(db, 'getKeys')
  if (!Array.isArray(keys) || keys.length > MAX_KEYS || keys.some(k => typeof k !== 'string')) throw failure('CLOUD_IO')
  const commits = []
  for (const key of keys) {
    const match = MANIFEST.exec(key)
    if (!match) continue
    const [, rev, time, hash, id] = match
    const data = { key, id, revision: parseInt(rev, 36), updatedAt: parseInt(time, 36), hash }
    if (valid(data)) commits.push(data)
  }
  return { keys, commits: commits.sort((a, b) => order(a, b) || b.id.localeCompare(a.id)) }
}

async function unpack(db, commit) {
  try {
    const meta = JSON.parse(await call(db, 'getItem', commit.key))
    if (meta?.v !== 1 || !stamp(meta.n) || !meta.n || meta.n > MAX_PARTS ||
        !stamp(meta.bytes) || !meta.bytes || meta.bytes > MAX_RAW ||
        !['raw', 'gzip'].includes(meta.codec)) throw failure('CLOUD_DATA')
    let encoded = ''
    for (let i = 0; i < meta.n; i += BATCH) {
      const keys = Array.from({ length: Math.min(BATCH, meta.n - i) }, (_, j) => partName(commit.id, i + j))
      const pieces = await call(db, 'getItems', keys)
      for (const key of keys) {
        const part = pieces?.[key]
        if (typeof part !== 'string' || part.length < 1 || part.length > CHUNK) throw failure('CLOUD_DATA')
        encoded += part
      }
    }
    let bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0))
    if (meta.codec === 'gzip') {
      if (!globalThis.DecompressionStream) throw failure('CLOUD_CODEC')
      bytes = await transform(bytes, new DecompressionStream('gzip'), meta.bytes)
    }
    if (bytes.length !== meta.bytes || await digest(bytes) !== commit.hash) throw failure('CLOUD_DATA')
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    if (!valid(data) || data.revision !== commit.revision || data.updatedAt !== commit.updatedAt) throw failure('CLOUD_DATA')
    return data
  } catch (e) {
    if (e?.code === 'CLOUD_IO' || e?.code === 'CLOUD_CODEC') throw e
    throw failure('CLOUD_DATA')
  }
}

export async function readCloud() {
  const db = storage()
  if (!db) return null
  const { commits } = await inventory(db)
  if (!commits.length) return null
  for (const commit of commits) {
    try { return await unpack(db, commit) }
    catch (e) { if (e.code !== 'CLOUD_DATA') throw e }
  }
  throw failure('CLOUD_DATA')
}

async function remove(db, keys) {
  for (let i = 0; i < keys.length; i += BATCH) {
    await call(db, 'removeItems', keys.slice(i, i + BATCH))
  }
}

// Удаляем лишь наши старые поколения и осиротевшие части. Не трогаем чужие
// ключи бота и ещё загружаемые части другой сессии, для которых нет манифеста.
async function collect(db, { keys, commits }, resetIds = null) {
  // При смене эпохи чистим только поколения, прочитанные до публикации.
  const old = commits.filter((c,i) => i >= KEEP || resetIds?.has(c.id))
  const obsolete = new Set(old.map(c => c.id))
  const live = new Set(commits.slice(0, KEEP).map(c => c.id).filter(id => !obsolete.has(id)))
  const cutoff = Date.now() - STAGING_TTL
  const parts = keys.filter(key => {
    const match = PART.exec(key)
    if (!match || live.has(match[1])) return false
    return obsolete.has(match[1]) || parseInt(match[1].split('-')[0], 36) < cutoff
  })
  await remove(db, old.map(c => c.key))
  await remove(db, parts)
}

async function putParts(db, keys, text) {
  // У Telegram нет пакетной записи. Ограничиваем число одновременных запросов.
  for (let i = 0; i < keys.length; i += 4) {
    const result = await Promise.allSettled(keys.slice(i, i + 4).map((key, j) =>
      call(db, 'setItem', key, text.slice((i + j) * CHUNK, (i + j + 1) * CHUNK))))
    if (result.some(r => r.status === 'rejected')) throw failure('CLOUD_IO')
  }
}

function checkFresh(head, snapshot) {
  if (head && order(head, snapshot) < 0) throw failure('CLOUD_STALE')
}

async function publish(db, snapshot, raw, resetCloud) {
  const first = await inventory(db)
  snapshot.hash = await digest(raw)
  const head = first.commits[0]
  checkFresh(head, snapshot)
  if (head && !order(head, snapshot)) {
    try { await unpack(db, head); return true }
    catch (e) { if (e.code !== 'CLOUD_DATA') throw e }
  }
  const { codec, text } = await pack(raw)
  const n = Math.ceil(text.length / CHUNK)
  if (n > MAX_PARTS) throw failure('CLOUD_LIMIT')
  if (first.keys.length + n + 1 > MAX_KEYS) {
    await collect(db, first)
    if ((await inventory(db)).keys.length + n + 1 > MAX_KEYS) throw failure('CLOUD_LIMIT')
  }
  const random = Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, '0')).join('')
  const id = Date.now().toString(36) + '-' + random
  const key = ['hsp1m', snapshot.revision.toString(36), snapshot.updatedAt.toString(36), snapshot.hash, id].join('_')
  const parts = Array.from({ length: n }, (_, i) => partName(id, i))
  try {
    await putParts(db, parts, text)
    const staged = await inventory(db)
    checkFresh(staged.commits[0], snapshot)
    if (staged.keys.length >= MAX_KEYS) throw failure('CLOUD_LIMIT')
  } catch (e) {
    await remove(db, parts).catch(() => {})
    throw e
  }
  // Манифест публикуется последним. Если ответ потерялся, части оставляем на месте:
  // операция могла завершиться в Telegram уже после истечения локального тайм-аута.
  await call(db, 'setItem', key, JSON.stringify({ v: 1, n, codec, bytes: raw.length }))
  const final = await inventory(db)
  checkFresh(final.commits[0], snapshot)
  if (!final.commits.some(c => c.id === id)) throw failure('CLOUD_IO')
  await collect(db, final, resetCloud ? new Set(first.commits.map(c => c.id)) : null).catch(() => {})
  return true
}

let queue = Promise.resolve()

export async function writeCloud(account, {resetCloud = false} = {}) {
  const db = storage()
  if (!db) return false
  if (!valid(account)) throw failure('CLOUD_DATA')
  // Снимаем копию до первого await: игра может изменять тот же объект на следующем ходу.
  const snapshot = { revision: account.revision, updatedAt: account.updatedAt }
  let raw
  try { raw = new TextEncoder().encode(JSON.stringify(account)) }
  catch { throw failure('CLOUD_DATA') }
  if (raw.length > MAX_RAW) throw failure('CLOUD_LIMIT')
  const task = queue.then(() => publish(db, snapshot, raw, resetCloud))
  queue = task.catch(() => {})
  return task
}
