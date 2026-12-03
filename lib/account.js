// Credential-free HTTP/DTO boundary shared by the two private Settings routes.
import { clientRequestSchema } from '@deepseek-ai/dsh-client-connection'

const MICROS_PER_USD = 1_000_000
const MAX_RPC_BYTES = 4096
const MAX_USAGE_BYTES = 1024 * 1024
const MAX_MODEL_ROWS = 2048
export const nonnegativeInteger = value => Number.isSafeInteger(value) && value >= 0 ? value : null
export function safeUsd(micros) {
  const value = nonnegativeInteger(micros)
  return value === null ? null : value / MICROS_PER_USD
}

class BodyTooLarge extends Error {}

/** Bound actual bytes, including chunked bodies. Do not cancel the inbound RPC
 * stream: the DSH carrier owns closing the connection after an early response. */
export async function readJson(message, limit, cancelOnLimit = false) {
  const declared = message.headers.get('content-length')
  if (declared !== null && Number(declared) > limit) {
    if (cancelOnLimit) void message.body?.cancel().catch(() => {})
    throw new BodyTooLarge()
  }
  if (!message.body) throw new SyntaxError('Missing JSON body')
  const reader = message.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  const chunks = []
  let size = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) throw new BodyTooLarge()
      chunks.push(decoder.decode(value, { stream: true }))
    }
    chunks.push(decoder.decode())
    return JSON.parse(chunks.join(''))
  } catch (error) {
    if (cancelOnLimit) void reader.cancel().catch(() => {})
    throw error
  } finally {
    reader.releaseLock()
  }
}

export function publicError(code) {
  return Object.assign(new Error(code), { code })
}

/** Aborting one consumer must not cancel work shared by other Settings clients. */
export function waitFor(operation, signal) {
  if (!signal) return operation
  if (signal.aborted) return Promise.reject(signal.reason)
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason)
    signal.addEventListener('abort', abort, { once: true })
    operation.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort))
  })
}

function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return null
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null
}

function rollingDate(value, now, span) {
  const iso = date(value)
  const timestamp = iso === null ? NaN : Date.parse(iso)
  // The documented v1 contract calls this an expiry. Some live payloads instead
  // contain past timestamps, and an official client adds the span. Don't guess
  // a future time when the payload contradicts the documented expiry contract.
  return timestamp > now && timestamp <= now + span ? iso : null
}

function quota(used, limit) {
  const available = used !== null && limit !== null && limit > 0
  return {
    used,
    limit,
    remaining: available ? Math.max(0, limit - used) : null,
    usedPercent: available ? Math.min(100, used / limit * 100) : null,
  }
}

/** Read and validate real account figures; no email, secret or raw vendor JSON leaves the Host. */
export async function fetchUsage(url, key, timeoutMs, signal) {
  if (typeof key !== 'string' || key.length === 0) throw publicError('MISSING_CREDENTIAL')
  let endpoint
  try { endpoint = new URL(url) } catch { throw publicError('USAGE_UNAVAILABLE') }
  if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password) throw publicError('USAGE_UNAVAILABLE')
  let response
  try {
    const timeout = AbortSignal.timeout(timeoutMs)
    response = await fetch(endpoint.href, {
      headers: { accept: 'application/json', authorization: `Bearer ${key}` },
      redirect: 'error',
      cache: 'no-store',
      signal: signal === undefined ? timeout : AbortSignal.any([signal, timeout]),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw publicError('USAGE_UNAVAILABLE')
  }
  if (!response.ok) {
    void response.body?.cancel().catch(() => {})
    const denied = response.status === 401 || response.status === 403
    throw publicError(denied ? 'USAGE_AUTH_FAILED' : 'USAGE_HTTP_ERROR')
  }
  let body
  try { body = await readJson(response, MAX_USAGE_BYTES, true) } catch (error) {
    if (signal?.aborted) throw error
    throw publicError('USAGE_INVALID_RESPONSE')
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)
    || (Object.hasOwn(body, 'api_version') && body.api_version !== 1)) {
    throw publicError('USAGE_INVALID_RESPONSE')
  }
  const includedUsd = safeUsd(body.credits_included_micros)
  const remainingUsd = safeUsd(body.credits_remaining_micros)
  if (includedUsd === null || remainingUsd === null) throw publicError('USAGE_INVALID_RESPONSE')
  const now = Date.now()
  const hour = 3_600_000
  const windows = [
    { id: '5h', unit: 'credits', ...quota(safeUsd(body.cost_5h_micros), safeUsd(body.credits_per_5h_micros)),
      resetsAt: rollingDate(body.oldest_5h, now, 5 * hour), rolling: true },
    { id: '7d', unit: 'credits', ...quota(safeUsd(body.cost_7d_micros), safeUsd(body.credits_per_week_micros)),
      resetsAt: rollingDate(body.oldest_7d, now, 7 * 24 * hour), rolling: true },
  ]
  const aggregate = Array.isArray(body.model_windows) ? body.model_windows : null
  const legacy = body.model_window && typeof body.model_window === 'object' && !Array.isArray(body.model_window)
    ? [body.model_window] : null
  const raw = aggregate ?? legacy
  const modelWindows = new Map()
  for (const item of (raw ?? []).slice(0, MAX_MODEL_ROWS)) {
    if (typeof item?.model !== 'string' || !item.model.trim() || item.model.length > 160 || modelWindows.has(item.model)) continue
    const used = nonnegativeInteger(item.used)
    const limit = nonnegativeInteger(item.limit)
    if (used === null && limit === null) continue
    modelWindows.set(item.model, { model: item.model, ...quota(used, limit) })
  }
  const periodEnd = date(body.period_end)
  return {
    plan: typeof body.plan === 'string' && body.plan.trim() ? body.plan.trim().slice(0, 80) : 'OpenKodo',
    includedUsd,
    remainingUsd,
    usedUsd: includedUsd > 0 && remainingUsd <= includedUsd ? includedUsd - remainingUsd : null,
    remainingPercent: includedUsd > 0 && remainingUsd <= includedUsd ? remainingUsd / includedUsd * 100 : null,
    windows,
    modelWindows: raw === null ? null : [...modelWindows.values()],
    requests: {
      used5h: nonnegativeInteger(body.requests_5h),
      limit5h: nonnegativeInteger(body.requests_limit_5h),
      used7d: nonnegativeInteger(body.requests_7d),
    },
    periodEnd: periodEnd !== null && Date.parse(periodEnd) > now ? periodEnd : null,
    fetchedAt: new Date(now).toISOString(),
  }
}

function registerRpc(connection, method, load, fallback, errorCodes) {
  const allowed = new Set(errorCodes)
  return connection.fetch.register({
    path: `/api/${method}`,
    methods: ['POST'],
    requestBody: 'streaming',
    async fetch(request) {
      if (request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase() !== 'application/json') {
        return new Response('Expected JSON', { status: 415 })
      }
      let envelope
      try {
        envelope = clientRequestSchema.safeParse(await readJson(request, MAX_RPC_BYTES))
      } catch (error) {
        return new Response(null, { status: error instanceof BodyTooLarge ? 413 : 400 })
      }
      if (!envelope.success || envelope.data.method !== method) return new Response('Invalid RPC', { status: 400 })
      const payload = envelope.data.payload
      if (payload !== undefined && (payload === null || Array.isArray(payload) || typeof payload !== 'object'
        || Object.keys(payload).some(key => key !== 'force')
        || (Object.hasOwn(payload, 'force') && typeof payload.force !== 'boolean'))) {
        return new Response('Invalid parameters', { status: 400 })
      }
      let result
      try {
        request.signal.throwIfAborted()
        const value = await load({ force: payload?.force === true, signal: request.signal })
        request.signal.throwIfAborted()
        result = { ok: true, value }
      } catch (error) {
        const code = request.signal.aborted ? 'REQUEST_ABORTED' : allowed.has(error?.code) ? error.code : fallback
        result = { ok: false, error: { code, message: code, details: {} } }
      }
      return Response.json(
        { type: 'server-response', rpcId: envelope.data.rpcId, result },
        { headers: { 'cache-control': 'no-store' } },
      )
    },
  })
}

export function registerUsageRpc(connection, load) {
  return registerRpc(connection, 'openkodo/usage', load, 'USAGE_UNAVAILABLE', [
    'MISSING_CREDENTIAL', 'USAGE_AUTH_FAILED', 'USAGE_HTTP_ERROR', 'USAGE_UNAVAILABLE', 'USAGE_INVALID_RESPONSE',
  ])
}

export function registerCatalogueRpc(connection, load) {
  return registerRpc(connection, 'openkodo/catalogue', load, 'CATALOGUE_UNAVAILABLE', ['CATALOGUE_UNAVAILABLE'])
}
