/** OpenKodo catalogue, account Settings RPCs and OpenAI-compatible DSH provider. */
import z from '@deepseek-ai/schemastery'
import { INVALID_CREDENTIAL_CODE, LlmError, resolveImageAttachmentAccess, resolveRetryPolicy } from '@deepseek-ai/dsh-llm'
import { PiAiAdapter } from '@deepseek-ai/dsh-llm-pi-ai'
import { credentialRef, normalizeApiKey } from '@deepseek-ai/dsh-credentials'
import { launchEnvironmentOf } from '@deepseek-ai/dsh-launch-environment'
import { createProvider } from '@earendil-works/pi-ai/models'
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy'
import { fetchUsage, nonnegativeInteger, publicError, readJson, registerCatalogueRpc, registerUsageRpc, safeUsd, waitFor } from './account.js'
import { createReasoningTransport, fetchAccountModels } from './capabilities.js'

export { fetchUsage, registerCatalogueRpc, registerUsageRpc }
export const name = 'openkodo'
export const inject = ['llm']

const PROVIDER = name
const KEY_REF = 'OPENKODO_API_KEY'
const BASE_URL = 'https://api.openkodo.dev/v1'
const CATALOGUE_URL = 'https://api.openkodo.dev/api/public/models'
const USAGE_URL = 'https://api.openkodo.dev/api/plugin/usage'
const MAX_CATALOGUE_BYTES = 2 * 1024 * 1024
const CATALOGUE_RETRY_DELAY_MS = 15_000

/** Keep the credential diagnosis local: DSH 0.3 moved key normalization to dsh-credentials. */
function assertUsableApiKey(raw, pkg, ref) {
  const checked = normalizeApiKey(raw)
  if (checked.ok) return checked.value
  throw new LlmError(
    checked.reason === 'empty'
      ? `${pkg}: the API key resolved from ${ref} is blank; set ${ref} to the raw key`
        + ' (the web Models page writes it) or export it in the launching environment'
      : `${pkg}: the API key resolved from ${ref} contains characters no HTTP header can carry;`
        + ` set ${ref} to the raw key alone (the web Models page writes it)`,
    INVALID_CREDENTIAL_CODE,
  )
}

export const Config = z.object({
  apiKeyEnv: z.string().role('credential-ref').default(KEY_REF).volatile(),
  baseURL: z.string().default(BASE_URL),
  catalogURL: z.string().default(CATALOGUE_URL),
  usageURL: z.string().default(USAGE_URL),
  displayName: z.string().default('OpenKodo'),
  // This controls visibility only; an existing session may keep using a hidden model.
  models: z.array(z.string()).default([]).volatile(),
  catalogMaxAgeMs: z.natural().default(600_000),
  catalogTimeoutMs: z.natural().default(8_000),
  usageCacheMs: z.natural().default(30_000),
  usageTimeoutMs: z.natural().default(10_000),
})

const FALLBACK_MODELS = [
  { code: 'deepseek-v4.1-flash-1017', name: 'DeepSeek V4.1 Flash', context_window: 1_000_000, max_output: 65_536, capabilities: ['vision'] },
  { code: 'deepseek-v4-pro-0813', name: 'DeepSeek V4 Pro', context_window: 1_000_000, max_output: 131_072 },
  { code: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', context_window: 1_000_000, max_output: 64_000, capabilities: ['vision'] },
  { code: 'glm-5.3', name: 'GLM-5.3', context_window: 1_000_000, max_output: 131_072 },
  { code: 'gpt-6.2-sol', name: 'GPT 6.2 Sol', context_window: 1_052_672, max_output: 128_000, capabilities: ['vision'] },
]

function plainOptions(config) {
  const unwrap = value => typeof value?.get === 'function' ? value.get() : value
  return {
    apiKeyEnv: unwrap(config.apiKeyEnv)?.trim() || KEY_REF,
    baseURL: config.baseURL || BASE_URL,
    catalogURL: config.catalogURL || CATALOGUE_URL,
    usageURL: config.usageURL || USAGE_URL,
    displayName: config.displayName?.trim() || 'OpenKodo',
    models: [...new Set(unwrap(config.models) ?? [])],
    catalogMaxAgeMs: config.catalogMaxAgeMs ?? 600_000,
    catalogTimeoutMs: config.catalogTimeoutMs ?? 8_000,
    usageCacheMs: config.usageCacheMs ?? 30_000,
    usageTimeoutMs: config.usageTimeoutMs ?? 10_000,
  }
}

function positiveInteger(value) {
  const count = nonnegativeInteger(value)
  return count > 0 ? count : undefined
}

/** Settings DTO preserves missing prices as null and explicit zero as zero. */
function catalogueModel(entry) {
  const rates = {
    input: safeUsd(entry.input_price_micros_per_mtok),
    output: safeUsd(entry.output_price_micros_per_mtok),
    cacheRead: safeUsd(entry.cached_input_price_micros_per_mtok),
    cacheWrite: safeUsd(entry.cache_write_price_micros_per_mtok),
  }
  const contextWindow = positiveInteger(entry.context_window) ?? 131_072
  return {
    id: entry.code,
    name: typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim().slice(0, 160) : entry.code,
    contextWindow,
    maxTokens: Math.min(contextWindow, positiveInteger(entry.max_output) ?? 8_192),
    inputModalities: Array.isArray(entry.capabilities) && entry.capabilities.includes('vision') ? ['text', 'image'] : ['text'],
    cost: Object.values(rates).every(rate => rate === null) ? null : rates,
    creditMultiplier: typeof entry.credit_multiplier === 'number' && Number.isFinite(entry.credit_multiplier)
      && entry.credit_multiplier >= 0 ? entry.credit_multiplier : null,
  }
}

function toPiModel({ id, name, contextWindow, maxTokens, inputModalities, cost }, baseURL, thinkingLevelMap) {
  return {
    id, name, contextWindow, maxTokens,
    provider: PROVIDER,
    api: 'openai-completions',
    baseUrl: baseURL,
    input: [...inputModalities],
    // The generic adapter expects numeric rate defaults for its own estimates.
    cost: { input: cost?.input ?? 0, output: cost?.output ?? 0, cacheRead: cost?.cacheRead ?? 0, cacheWrite: cost?.cacheWrite ?? 0 },
    // Only the authenticated, exact-model descriptor can advertise selectable efforts.
    reasoning: thinkingLevelMap !== undefined,
    ...(thinkingLevelMap === undefined ? {} : { thinkingLevelMap }),
    compat: {
      supportsReasoningEffort: thinkingLevelMap !== undefined,
      thinkingFormat: 'openai',
      supportsUsageInStreaming: true,
      maxTokensField: 'max_tokens',
    },
  }
}

/**
 * DSH 0.3 derives an implied `defaultEffort: 'off'` from pi-ai metadata and
 * then materializes it on requests that named no effort. OpenKodo can omit
 * reasoning_effort for its provider default while sending an explicit "none"
 * for Off, so keep those choices distinct by reporting no implied default.
 */
function withoutImpliedOffDefault(info) {
  if (info?.reasoning?.defaultEffort !== 'off') return info
  const { defaultEffort: _impliedOff, ...reasoning } = info.reasoning
  return { ...info, reasoning }
}

function apiKeyAuth() {
  return {
    apiKey: {
      name: 'OpenKodo API key',
      resolve: ({ credential }) => Promise.resolve({
        auth: credential?.key === undefined ? {} : { apiKey: credential.key },
        source: 'OpenKodo',
      }),
    },
  }
}

const auth = {
  credentials: {
    async read() { return undefined },
    async list() { return [] },
    async modify() { throw new LlmError('openkodo: store the API key in DSH credentials', 'UNSTORABLE_PROVIDER_ID') },
    async delete() {},
  },
  authContext: {
    async env() { return undefined },
    async fileExists() { return false },
  },
}

async function resolveApiKey(ctx, ref) {
  const credentials = ctx.get('credentials')
  const hit = credentials === undefined
    ? launchEnvironmentOf(ctx).get(ref)?.value
    : (await credentials.resolve(credentialRef(ref)))?.value
  if (typeof hit !== 'string' || !hit.trim()) return undefined
  return assertUsableApiKey(hit, PROVIDER, ref)
}

async function fetchCatalogue(url, timeoutMs, signal) {
  const response = await fetch(url, {
    headers: { accept: 'application/json' },
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]),
  })
  if (!response.ok) {
    void response.body?.cancel().catch(() => {})
    throw publicError('CATALOGUE_UNAVAILABLE')
  }
  const body = await readJson(response, MAX_CATALOGUE_BYTES, true)
  const entries = Array.isArray(body?.models) ? body.models : Array.isArray(body) ? body : null
  if (entries === null || entries.length > 2048) throw publicError('CATALOGUE_UNAVAILABLE')
  const chat = new Map()
  for (const entry of entries) {
    if (typeof entry?.kind !== 'string') throw publicError('CATALOGUE_UNAVAILABLE')
    if (entry.kind !== 'chat' || entry.is_active === false) continue
    if (typeof entry.code !== 'string' || entry.code.length > 160 || !entry.code.trim()) throw publicError('CATALOGUE_UNAVAILABLE')
    if (!chat.has(entry.code)) chat.set(entry.code, catalogueModel(entry))
  }
  return [...chat.values()]
}

export function apply(ctx, config) {
  const options = () => plainOptions(config)
  const initial = options()
  const settingsNs = ctx.fiber.entry?.options.id ?? name
  const lifetime = new AbortController()
  const fallbackCatalogue = FALLBACK_MODELS.map(catalogueModel)
  let catalogue
  let catalogueLoadedAt
  let catalogueFailedAt
  let catalogueLoading
  let usageCache
  let usageLoading
  let usageGeneration = new AbortController()
  let accountModels
  let accountIds
  let accountSignature
  let accountStatus = 'unavailable'
  let accountLoadedAt
  let accountRetryAt
  let accountLoading
  let accountGeneration = new AbortController()

  const invalidateUsage = () => {
    usageGeneration.abort()
    usageGeneration = new AbortController()
    usageCache = undefined
    usageLoading = undefined
  }
  const invalidateAccountModels = () => {
    accountGeneration.abort()
    accountGeneration = new AbortController()
    accountModels = undefined
    accountIds = undefined
    accountSignature = undefined
    accountStatus = 'unavailable'
    accountLoadedAt = undefined
    accountRetryAt = undefined
    accountLoading = undefined
  }
  ctx.effect?.(() => () => {
    lifetime.abort()
    invalidateUsage()
    invalidateAccountModels()
  })

  const notifyModels = () => {
    if (lifetime.signal.aborted) return
    try { ctx.emit('llm/models-updated', PROVIDER) }
    catch { console.warn('[openkodo] could not notify model selectors') }
  }

  const refreshCatalogue = (force = false) => {
    if (lifetime.signal.aborted) return Promise.resolve()
    if (catalogueLoading !== undefined) return catalogueLoading
    const current = options()
    const now = Date.now()
    if (!force && (catalogueFailedAt !== undefined
      ? now - catalogueFailedAt < CATALOGUE_RETRY_DELAY_MS
      : catalogueLoadedAt !== undefined && now - catalogueLoadedAt < current.catalogMaxAgeMs)) return Promise.resolve()
    catalogueLoading = (async () => {
      try {
        const next = await fetchCatalogue(current.catalogURL, current.catalogTimeoutMs, lifetime.signal)
        lifetime.signal.throwIfAborted()
        const changed = JSON.stringify(next) !== JSON.stringify(catalogue)
        if (changed) catalogue = next
        catalogueFailedAt = undefined
        catalogueLoadedAt = Date.now()
        if (changed) notifyModels()
      } catch {
        if (lifetime.signal.aborted) return
        catalogueFailedAt = Date.now()
        console.warn('[openkodo] catalogue unavailable; keeping the last available models')
      }
    })().finally(() => { catalogueLoading = undefined })
    return catalogueLoading
  }

  const publishAccountModels = (next, status) => {
    const signature = next === undefined ? undefined : JSON.stringify(next)
    const changed = signature !== accountSignature || status !== accountStatus
    if (signature !== accountSignature) {
      accountModels = next
      accountIds = next === undefined ? undefined : new Set(next.ids)
      accountSignature = signature
    }
    accountStatus = status
    if (changed) notifyModels()
  }

  const refreshAccountModels = (force = false) => {
    if (lifetime.signal.aborted) return Promise.resolve()
    if (accountLoading !== undefined) return accountLoading.promise
    const current = options()
    const now = Date.now()
    if (!force && (accountRetryAt !== undefined ? now < accountRetryAt
      : accountLoadedAt !== undefined && now - accountLoadedAt < current.catalogMaxAgeMs)) return Promise.resolve()
    const generation = accountGeneration.signal
    const record = { promise: undefined }
    record.promise = (async () => {
      try {
        const key = await resolveApiKey(ctx, current.apiKeyEnv)
        generation.throwIfAborted()
        const next = key === undefined ? undefined : await fetchAccountModels(initial.baseURL, key, current.catalogTimeoutMs, generation)
        generation.throwIfAborted()
        accountLoadedAt = next === undefined ? undefined : Date.now()
        accountRetryAt = next === undefined ? Date.now() + CATALOGUE_RETRY_DELAY_MS : undefined
        publishAccountModels(next, key === undefined ? 'missing-key' : next === undefined ? 'unauthorized' : 'ready')
      } catch {
        if (generation.aborted) return
        accountRetryAt = Date.now() + CATALOGUE_RETRY_DELAY_MS
        // Retain the last successfully verified directory only for this same credential generation.
        publishAccountModels(accountModels, accountModels === undefined ? 'unavailable' : 'stale')
      }
    })().finally(() => { if (accountLoading === record) accountLoading = undefined })
    accountLoading = record
    return record.promise
  }

  const withAccountChatModels = publicModels => {
    if (!accountModels?.chat.length) return publicModels
    const known = new Set(publicModels.map(model => model.id))
    const additions = accountModels.chat.filter(model => !known.has(model.id))
    return additions.length ? [...publicModels, ...additions] : publicModels
  }

  const readPublicCatalogue = async (force, signal) => {
    const scoped = signal === undefined ? lifetime.signal : AbortSignal.any([signal, lifetime.signal])
    scoped.throwIfAborted()
    await waitFor(refreshCatalogue(force), scoped)
    scoped.throwIfAborted()
    if (catalogue === undefined) throw publicError('CATALOGUE_UNAVAILABLE')
    return catalogue
  }

  const readCatalogue = async ({ force = false, signal } = {}) => {
    const scoped = AbortSignal.any([lifetime.signal, accountGeneration.signal, ...(signal ? [signal] : [])])
    scoped.throwIfAborted()
    await waitFor(Promise.all([refreshCatalogue(force), refreshAccountModels(force)]), scoped)
    scoped.throwIfAborted()
    const publicUnavailable = catalogue === undefined
    // An initial public outage is not an account failure. Keep verified chat
    // routes usable without turning bundled descriptors into public pricing.
    const models = withAccountChatModels(catalogue ?? fallbackCatalogue.filter(model => accountIds?.has(model.id)))
    return {
      models: models.map(model => ({ ...model,
        ...(publicUnavailable ? { cost: null, creditMultiplier: null } : {}),
        availability: accountIds === undefined ? 'unknown' : accountIds.has(model.id) ? 'available' : 'unavailable',
      })),
      stale: !publicUnavailable && catalogueFailedAt !== undefined,
      ...(publicUnavailable ? { publicUnavailable: true } : {}),
      accountStatus,
    }
  }

  const readUsage = async ({ force = false, signal } = {}) => {
    signal?.throwIfAborted()
    lifetime.signal.throwIfAborted()
    const current = options()
    const ref = current.apiKeyEnv
    const generation = usageGeneration.signal
    const scoped = signal === undefined ? generation : AbortSignal.any([signal, generation])
    if (!force && usageCache?.ref === ref && usageCache.expiresAt > Date.now()) return usageCache.value
    if (usageLoading?.ref !== ref) {
      const record = { ref, promise: undefined }
      record.promise = (async () => {
        const key = await resolveApiKey(ctx, ref)
        generation.throwIfAborted()
        if (key === undefined) throw publicError('MISSING_CREDENTIAL')
        const value = await fetchUsage(current.usageURL, key, current.usageTimeoutMs, generation)
        generation.throwIfAborted()
        usageCache = { ref, value, expiresAt: Date.now() + current.usageCacheMs }
        return value
      })().finally(() => { if (usageLoading === record) usageLoading = undefined })
      usageLoading = record
    }
    const value = await waitFor(usageLoading.promise, scoped)
    scoped.throwIfAborted()
    return value
  }

  ctx.inject(['connection'], (child) => {
    child.effect(() => registerUsageRpc(child.connection, readUsage), 'openkodo: authenticated usage RPC')
    child.effect(() => registerCatalogueRpc(child.connection, readCatalogue), 'openkodo: catalogue RPC')
  })
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber))
  })

  // A captured PiAiAdapter call keeps its descriptors, base URL and credential
  // reference even when catalogue refresh or a volatile update runs mid-turn.
  let profileCache
  const retryPolicy = resolveRetryPolicy(undefined, PROVIDER)
  const reasoningTransport = createReasoningTransport(openAICompletionsApi())
  const profiles = () => {
    const current = options()
    const publicModels = catalogue ?? fallbackCatalogue
    if (profileCache?.publicModels === publicModels && profileCache.accountModels === accountModels
      && profileCache.ref === current.apiKeyEnv) return profileCache.profiles
    const models = withAccountChatModels(publicModels)
    const efforts = accountModels?.efforts
    const ref = credentialRef(current.apiKeyEnv)
    const piProvider = createProvider({
      id: PROVIDER,
      name: initial.displayName,
      baseUrl: initial.baseURL,
      auth: apiKeyAuth(),
      models: models.map(model => toPiModel(model, initial.baseURL,
        efforts && Object.hasOwn(efforts, model.id) ? efforts[model.id] : undefined)),
      api: reasoningTransport.api,
    })
    const map = new Map([[PROVIDER, {
      provider: PROVIDER,
      displayName: initial.displayName,
      apiKeyEnv: ref,
      streamIdleTimeoutMs: 300_000,
      maxRequestImageBytes: 20 * 1024 * 1024,
      maxRequestImages: 50,
      imageOffloadCountQuantum: 10,
      requestImagePixelBudget: 2048 * 2048,
      requestImageMaxBytes: 1024 * 1024,
      retryPolicy,
      piProvider,
      modelErrors: new Map(),
      configuredMaxTokens: new Map(),
    }]])
    profileCache = { publicModels, accountModels, ref, profiles: map }
    return map
  }

  const adapter = new PiAiAdapter({
    profiles,
    async resolveApiKey(_provider, profile) {
      const ref = profile.apiKeyEnv
      const key = await resolveApiKey(ctx, ref)
      if (key !== undefined) return key
      throw new LlmError(`openkodo: no API key; save ${ref} in Settings → OpenKodo or the launching environment`, 'MISSING_CREDENTIAL')
    },
    auth,
    resolveAttachments: () => ctx.get('attachments'),
    resolveImageAccess: (attachments, ref) => resolveImageAttachmentAccess(attachments, hostPath => ctx.get('fs')?.processPathFromHostPath(hostPath), ref),
  })

  adapter.listModels = async (provider) => {
    if (provider !== PROVIDER) throw new LlmError(`openkodo: unknown provider ${provider}`, 'NO_ADAPTER')
    await Promise.all([refreshCatalogue(), refreshAccountModels()])
    if (accountIds === undefined || lifetime.signal.aborted) return []
    const allow = new Set(options().models)
    return withAccountChatModels(catalogue ?? fallbackCatalogue)
      .filter(model => accountIds.has(model.id) && (allow.size === 0 || allow.has(model.id)))
      .map(({ id, name, inputModalities }) => ({ provider, id, name, inputModalities: [...inputModalities] }))
  }
  const refreshForModel = async (provider, model, signal) => {
    if (provider !== PROVIDER) return
    const scoped = signal === undefined ? lifetime.signal : AbortSignal.any([signal, lifetime.signal])
    scoped.throwIfAborted()
    const publicRefresh = refreshCatalogue()
    const models = catalogue ?? fallbackCatalogue
    const accountRefresh = refreshAccountModels()
    await waitFor(models.some(entry => entry.id === model)
      ? accountRefresh : Promise.all([publicRefresh, accountRefresh]), scoped)
    scoped.throwIfAborted()
  }
  const resolveModel = adapter.resolveModel.bind(adapter)
  adapter.resolveModel = async (provider, model, signal) => {
    await refreshForModel(provider, model, signal)
    return withoutImpliedOffDefault(await resolveModel(provider, model, signal))
  }
  const prepareCall = adapter.prepareCall.bind(adapter)
  adapter.prepareCall = async (provider, model, signal) => {
    await refreshForModel(provider, model, signal)
    const prepared = await prepareCall(provider, model, signal)
    return {
      ...prepared,
      model: withoutImpliedOffDefault(prepared.model),
      stream: request => reasoningTransport.stream(prepared.stream, request),
    }
  }
  const stream = adapter.stream.bind(adapter)
  adapter.stream = async function* (request) {
    await refreshForModel(request.provider, request.model, request.signal)
    yield* reasoningTransport.stream(stream, request)
  }

  const directoryEntries = ref => [{
    provider: PROVIDER,
    displayName: initial.displayName,
    settingsNs,
    settingsPath: [],
    defaultBaseURL: initial.baseURL,
    nativeAuth: { env: [ref], oauth: false },
  }]
  const directory = ctx.llm.registerConfigurableProviders(directoryEntries(initial.apiKeyEnv))
  ctx.llm.registerAdapter([PROVIDER], adapter)
  ctx.llm.registerModelDiscovery(settingsNs, async (_request, signal) => {
    const models = await readPublicCatalogue(true, signal)
    // Generic discovery is public and excludes account status and rate metadata.
    return models.map(({ id, name, contextWindow, maxTokens, inputModalities }) => ({
      id, name, contextWindow, maxTokens, inputModalities: [...inputModalities],
    }))
  })

  let lastRef = initial.apiKeyEnv
  let lastModels = JSON.stringify([...initial.models].sort())
  const reloadAccount = () => {
    const hadAccountModels = accountModels !== undefined
    invalidateUsage()
    invalidateAccountModels()
    if (hadAccountModels) notifyModels()
    void refreshAccountModels()
  }
  ctx.on('credentials/reference-updated', ref => {
    if (ref === options().apiKeyEnv) reloadAccount()
  })
  ctx.on('loader/volatile-update', () => {
    const next = options()
    if (next.apiKeyEnv !== lastRef) {
      lastRef = next.apiKeyEnv
      directory?.replace(directoryEntries(lastRef))
      reloadAccount()
    }
    const selection = JSON.stringify([...next.models].sort())
    if (selection !== lastModels) {
      lastModels = selection
      notifyModels()
    }
  })
  void refreshCatalogue()
}
