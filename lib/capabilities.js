/** Authenticated model controls, separate from the keyless pricing catalogue. */
import { AsyncLocalStorage } from 'node:async_hooks'
import { readJson } from './account.js'

const MAX_MODELS_BYTES = 2 * 1024 * 1024
const LEVELS = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']

function thinkingLevels(model) {
  if (model.reasoning?.supported === false) return undefined
  if (Array.isArray(model.supported_parameters) && !model.supported_parameters.includes('reasoning_effort')) return undefined
  const advertised = model.reasoning?.efforts ?? model.reasoning_efforts
  if (!Array.isArray(advertised)) return undefined
  const levels = Object.fromEntries(LEVELS.map(level => [level, advertised.includes(level) ? level : null]))
  if (advertised.includes('none')) levels.off = 'none'
  return Object.values(levels).some(level => level !== null) ? levels : undefined
}

const positiveSize = value => Number.isSafeInteger(value) && value > 0 ? value : undefined

function chatDescriptor(model, id) {
  const architecture = model.architecture
  // The gateway currently assigns text->text and stream to video models too.
  // An account-only entry needs an explicit type; request parameters and
  // modalities are not evidence that Chat Completions accepts that model.
  if (model.kind !== 'chat') return undefined
  const contextWindow = positiveSize(model.context_length) ?? positiveSize(model.top_provider?.context_length) ?? 131_072
  const maxTokens = positiveSize(model.max_completion_tokens) ?? positiveSize(model.max_output_tokens)
    ?? positiveSize(model.top_provider?.max_completion_tokens) ?? 8_192
  return {
    id,
    name: typeof model.name === 'string' && model.name.trim() ? model.name.trim().slice(0, 160) : id,
    contextWindow,
    maxTokens: Math.min(contextWindow, maxTokens),
    inputModalities: Array.isArray(architecture?.input_modalities) && architecture.input_modalities.includes('image')
      ? ['text', 'image'] : ['text'],
    cost: null,
    creditMultiplier: null,
  }
}

/** Fetch exact-ID membership and optional controls without returning the raw account model list. */
export async function fetchAccountModels(baseURL, key, timeoutMs, signal) {
  const url = new URL(baseURL)
  // Never send a bearer key over plaintext or to another origin via a redirect.
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error('OpenKodo account catalogue requires a trusted HTTPS endpoint')
  }
  url.pathname = `${url.pathname.replace(/\/+$/, '')}/models`
  const response = await fetch(url.href, {
    headers: { authorization: `Bearer ${key}`, accept: 'application/json' },
    cache: 'no-store', redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]),
  })
  if (!response.ok) {
    void response.body?.cancel().catch(() => {})
    if (response.status === 401 || response.status === 403) return undefined
    throw new Error('OpenKodo model capability discovery unavailable')
  }
  const { data } = await readJson(response, MAX_MODELS_BYTES, true) ?? {}
  if (!Array.isArray(data) || data.length > 2048) throw new Error('Invalid OpenKodo model capability catalogue')
  const models = new Map()
  for (const model of data) {
    const id = model?.id
    if (typeof id !== 'string' || id.length > 160 || !id.trim()) throw new Error('Invalid OpenKodo model capability entry')
    if (models.has(id)) continue
    models.set(id, { chat: chatDescriptor(model, id), levels: thinkingLevels(model) })
  }
  const sorted = [...models].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
  return {
    ids: sorted.map(([id]) => id),
    chat: sorted.flatMap(([, entry]) => entry.chat === undefined ? [] : [entry.chat]),
    efforts: Object.fromEntries(sorted.flatMap(([id, entry]) => entry.levels === undefined ? [] : [[id, entry.levels]])),
  }
}

/**
 * DSH's Pi adapter forwards both an unspecified effort and explicit `off` as
 * no Pi `reasoning` option. Keep that distinction per streamed request, even
 * across concurrent preparations and lazy reads of the async iterator.
 */
export function createReasoningTransport(api) {
  const explicitOff = new AsyncLocalStorage()
  return {
    api: {
      ...api,
      streamSimple(model, context, options) {
        if (options?.reasoning === undefined && typeof model.thinkingLevelMap?.off === 'string' && explicitOff.getStore() !== true) {
          model = { ...model, thinkingLevelMap: { ...model.thinkingLevelMap, off: null } }
        }
        return api.streamSimple(model, context, options)
      },
    },
    stream(stream, options) {
      const iterable = stream(options)
      const off = options.reasoningEffort === 'off'
      if (!off && explicitOff.getStore() !== true) return iterable
      return {
        [Symbol.asyncIterator]() {
          const iterator = iterable[Symbol.asyncIterator]()
          return {
            next: (...args) => explicitOff.run(off, () => iterator.next(...args)),
            return: iterator.return?.bind(iterator),
            throw: iterator.throw?.bind(iterator),
          }
        },
      }
    },
  }
}
