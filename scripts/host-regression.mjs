/** Host-only regression checks; no browser, credentials, or real network. */
import assert from 'node:assert/strict'
import { apply, Config, fetchUsage, registerCatalogueRpc, registerUsageRpc } from '../lib/index.js'
import { isVolatilePath, projectForm, volatileForm } from '@deepseek-ai/dsh-settings/schema'
import SettingsForms from '@deepseek-ai/dsh-settings'

// Exercise DSH's real settings projection/mutation with an in-memory profile.
assert.deepEqual(Object.keys(Config.dict).filter(key => isVolatilePath(Config, [key])).sort(), ['apiKeyEnv', 'models'])
const visibilityForm = volatileForm(Config)
assert.ok(visibilityForm)
assert.deepEqual(projectForm(visibilityForm, { apiKeyEnv: 'OPENKODO_API_KEY', models: ['model-b'], baseURL: 'not-editable' }), {
  apiKeyEnv: 'OPENKODO_API_KEY', models: ['model-b'],
})
let persistedProfile
const settingsEntry = { options: { id: 'openkodo' }, fiber: { runtime: { Config } } }
const settingsForms = Object.create(SettingsForms.prototype)
settingsForms.ownerContext = {
  configEditor: {
    entries: () => [settingsEntry],
    async edit(_entry, change) {
      persistedProfile = await change({ apiKeyEnv: 'OPENKODO_API_KEY', models: ['model-a'] }, {})
    },
  },
}
settingsForms.describe = () => [{ ns: 'openkodo', revision: 7 }]
await settingsForms.mutate('openkodo', [{ op: 'set', path: ['models'], value: ['model-b', 'model-c'] }], 7)
assert.deepEqual(persistedProfile, { apiKeyEnv: 'OPENKODO_API_KEY', models: ['model-b', 'model-c'] })

const provider = 'openkodo'
const keyRef = 'OPENKODO_HOST_REGRESSION_KEY'
const usageURL = 'https://openkodo.invalid/api/plugin/usage'
const catalogURL = 'https://openkodo.invalid/api/public/models'
const baseURL = 'https://openkodo.invalid/v1'
const modelsURL = `${baseURL}/models`
const modelList = (...ids) => Response.json({ object: 'list', data: ids.map(id => ({ id, object: 'model' })) })
const hour = 3_600_000
const now = Date.now()
const soon = new Date(now + hour).toISOString()
const weekly = new Date(now + 6 * 24 * hour).toISOString()
const nextMonth = new Date(now + 30 * 24 * hour).toISOString()
const expired = new Date(now - hour).toISOString()
const priced = {
  kind: 'chat', is_active: true, code: 'deepseek-v4.1-flash-economy',
  name: 'DeepSeek V4.1 Flash Economy', capabilities: ['vision'],
  context_window: 1_000_000, max_output: 65_536,
  input_price_micros_per_mtok: 300_000, output_price_micros_per_mtok: 1_200_000,
  cached_input_price_micros_per_mtok: 30_000, cache_write_price_micros_per_mtok: 0,
  credit_multiplier: 1.5,
}
const bare = {
  kind: 'chat', is_active: true, code: 'no-prices', name: 'No prices',
  context_window: 64_000, max_output: 8_192,
}
const partial = { ...bare, code: 'partial-pricing', input_price_micros_per_mtok: 0, output_price_micros_per_mtok: '7' }
const usageBody = (remainingUsd = 125) => ({
  api_version: 1,
  plan: 'Pro', credits_included_micros: 250_000_000, credits_remaining_micros: remainingUsd * 1_000_000,
  cost_5h_micros: 25_000_000, credits_per_5h_micros: 50_000_000,
  cost_7d_micros: 25_000_000, credits_per_week_micros: 100_000_000,
  oldest_5h: soon, oldest_7d: weekly, period_end: nextMonth,
  requests_5h: 10, requests_limit_5h: 100, requests_7d: 20,
  model_windows: [{ model: priced.code, used: 5, limit: 100 }],
})
const assertCode = code => error => error?.code === code
const deferred = () => Promise.withResolvers()
const tick = () => new Promise(resolve => setImmediate(resolve))
async function within(promise, message) {
  let timer
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), 2_000)
    })])
  } finally {
    clearTimeout(timer)
  }
}

let directUsage = { ...usageBody(), email: 'private@example.invalid', email_configured: true }
let usageInit
const originalFetch = globalThis.fetch
globalThis.fetch = async (url, init) => {
  assert.equal(String(url), usageURL)
  usageInit = init
  return Response.json(directUsage)
}
try {
  const value = await fetchUsage(usageURL, 'synthetic-secret', 1_000)
  assert.equal(usageInit.headers.authorization, 'Bearer synthetic-secret')
  assert.equal(usageInit.redirect, 'error')
  assert.equal(usageInit.cache, 'no-store')
  assert.equal(value.plan, 'Pro')
  assert.equal(value.includedUsd, 250)
  assert.equal(value.remainingUsd, 125)
  assert.equal(value.usedUsd, 125)
  assert.equal(value.remainingPercent, 50)
  assert.deepEqual(value.windows[0], {
    id: '5h', unit: 'credits', used: 25, limit: 50, remaining: 25, usedPercent: 50, resetsAt: soon, rolling: true,
  })
  assert.equal(value.windows[1].resetsAt, weekly)
  assert.equal(value.periodEnd, nextMonth)
  assert.deepEqual(value.requests, { used5h: 10, limit5h: 100, used7d: 20 })
  assert.deepEqual(value.modelWindows, [{ model: priced.code, used: 5, limit: 100, remaining: 95, usedPercent: 5 }])
  assert.equal(Object.hasOwn(value, 'emailConfigured'), false)
  assert.equal(Object.hasOwn(value, 'email'), false)
  assert.ok(!JSON.stringify(value).includes('private@example.invalid'))

  for (const field of ['credits_included_micros', 'credits_remaining_micros']) {
    for (const invalid of [undefined, null, false, '', '250000000', -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      directUsage = { ...usageBody(), [field]: invalid }
      await assert.rejects(fetchUsage(usageURL, 'synthetic-secret', 1_000), assertCode('USAGE_INVALID_RESPONSE'), `${field}: ${invalid}`)
    }
  }
  directUsage = {
    ...usageBody(), cost_5h_micros: undefined, credits_per_5h_micros: '50000000',
    cost_7d_micros: 0, credits_per_week_micros: false,
    oldest_5h: expired, oldest_7d: 'not a timestamp',
    requests_5h: 0, requests_limit_5h: null, requests_7d: 1.5,
    model_windows: [{ model: priced.code, used: 0, limit: '100' }],
  }
  const unreported = await fetchUsage(usageURL, 'synthetic-secret', 1_000)
  assert.deepEqual(unreported.windows.map(({ used, limit, remaining, usedPercent, resetsAt }) => ({ used, limit, remaining, usedPercent, resetsAt })), [
    { used: null, limit: null, remaining: null, usedPercent: null, resetsAt: null },
    { used: 0, limit: null, remaining: null, usedPercent: null, resetsAt: null },
  ])
  assert.deepEqual(unreported.requests, { used5h: 0, limit5h: null, used7d: null })
  assert.deepEqual(unreported.modelWindows, [{ model: priced.code, used: 0, limit: null, remaining: null, usedPercent: null }])
  assert.equal(Object.hasOwn(unreported, 'emailConfigured'), false)
  directUsage = { ...usageBody(), model_windows: undefined }
  assert.equal((await fetchUsage(usageURL, 'synthetic-secret', 1_000)).modelWindows, null)

  let rpcSequence = 0
  const envelope = (method, payload) => ({ type: 'client-request', rpcId: `test-${++rpcSequence}`, method, payload })
  const request = (route, body, init = {}) => new Request(`http://dsh.invalid${route.path}`, {
    method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body,
    ...(typeof body === 'string' ? {} : { duplex: 'half' }), ...init,
  })
  async function call(route, payload = {}, signal) {
    const message = envelope(route.path.slice(5), payload)
    const response = await route.fetch(request(route, JSON.stringify(message), { signal }))
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const { type, rpcId, result } = await response.json()
    assert.equal(type, 'server-response')
    assert.equal(rpcId, message.rpcId)
    return result
  }

  // Both routes use the same strict, byte-bounded RPC envelope. An oversized
  // sender need not finish uploading for the Host to decide it exceeds 4 KiB.
  for (const [method, register, sample, fallback] of [
    ['openkodo/usage', registerUsageRpc, value, 'USAGE_UNAVAILABLE'],
    ['openkodo/catalogue', registerCatalogueRpc, { models: [], stale: false, accountStatus: 'missing-key' }, 'CATALOGUE_UNAVAILABLE'],
  ]) {
    let route, unregistered, fail, seen
    const dispose = register({ fetch: { register(candidate) {
      route = candidate
      return () => { unregistered = true }
    } } }, options => {
      seen = options
      if (fail) throw new Error('private upstream error')
      return sample
    })
    assert.equal(route.path, `/api/${method}`)
    assert.deepEqual(route.methods, ['POST'])
    assert.equal(route.requestBody, 'streaming')
    for (const payload of [{}, { force: false }, { force: true }]) {
      assert.deepEqual(await call(route, payload), { ok: true, value: sample })
      assert.equal(seen.force, payload?.force === true)
      assert.ok(seen.signal instanceof AbortSignal)
    }
    seen = undefined
    for (const payload of [undefined, null, [], true, { force: 'true' }, { force: 1 }, { force: null }, { other: true }]) {
      const response = await route.fetch(request(route, JSON.stringify(envelope(method, payload))))
      assert.equal(response.status, 400, `${method}: ${JSON.stringify(payload)}`)
    }
    assert.equal((await route.fetch(request(route, JSON.stringify(envelope('openkodo/wrong', {}))))).status, 400)
    assert.equal((await route.fetch(request(route, '{'))).status, 400)
    assert.equal((await route.fetch(request(route, '{}', { headers: { 'content-type': 'text/plain' } }))).status, 415)
    assert.equal(seen, undefined, 'malformed requests never invoke the handler')

    const exactly = JSON.stringify(envelope(method, { force: false })).padEnd(4096)
    const bytes = new TextEncoder().encode(exactly)
    const stream = (chunks, close) => new ReadableStream({ start(controller) {
      for (const part of chunks) controller.enqueue(part)
      if (close) controller.close()
    } })
    assert.equal((await route.fetch(request(route, stream([bytes.subarray(0, 2000), bytes.subarray(2000)], true)))).status, 200)
    // 4095 characters but 4097 bytes; the sender leaves the stream open.
    const oversized = stream([bytes.subarray(0, 4094), new TextEncoder().encode('中')], false)
    const rejected = await within(route.fetch(request(route, oversized)), 'Host waited for EOF after exceeding 4 KiB')
    assert.equal(rejected.status, 413)
    await oversized.cancel()
    assert.equal((await route.fetch(request(route, '{}', { headers: {
      'content-type': 'application/json', 'content-length': '4097',
    } }))).status, 413)
    fail = true
    assert.deepEqual(await call(route), { ok: false, error: { code: fallback, message: fallback, details: {} } })
    dispose()
    assert.equal(unregistered, true)
  }

  function mount({ overrides = {}, parsedConfig, stubCatalogue, key, stubModels } = {}) {
    const routes = new Map(), listeners = new Map(), discoveries = new Map()
    const disposers = [], events = [], directory = [], replacements = [], usageRequests = [], catalogueRequests = [], modelRequests = []
    const keys = new Map(key === undefined ? [] : [[keyRef, key]])
    const fixture = {
      catalogue: stubCatalogue ?? (() => Response.json({ models: [priced, bare, partial, { ...priced, is_active: false, code: 'inactive' }, { kind: 'video' }] })),
      models: stubModels ?? (() => modelList(priced.code, bare.code, partial.code, 'inactive', 'opaque-unknown-id')),
      usage: (_init, sequence) => Response.json(usageBody(sequence)),
    }
    const config = parsedConfig ?? {
      apiKeyEnv: keyRef, baseURL, catalogURL, usageURL,
      displayName: 'OpenKodo', models: [], ...overrides,
    }
    globalThis.fetch = async (url, init) => {
      switch (String(url)) {
        case catalogURL:
          catalogueRequests.push(init)
          return fixture.catalogue(init)
        case modelsURL:
          modelRequests.push(new Request(url, init))
          return fixture.models(modelRequests.at(-1))
        case usageURL:
          usageRequests.push(init)
          return fixture.usage(init, usageRequests.length)
        default:
          throw new Error(`Unstubbed request: ${url}`)
      }
    }
    let adapter
    const effect = fn => {
      const dispose = fn()
      if (typeof dispose === 'function') disposers.push(dispose)
      return dispose
    }
    const ctx = {
      llm: {
        registerModelDiscovery(ns, discover) { discoveries.set(ns, discover); return () => discoveries.delete(ns) },
        registerConfigurableProviders(entries) {
          directory.push(entries)
          return Object.assign(() => {}, { replace(next) { replacements.push(next) }, [Symbol.dispose]() {} })
        },
        registerAdapter(_providers, next) { adapter = next },
      },
      fiber: { entry: { options: { id: provider } } },
      get(name) { return name === 'credentials' ? { async resolve(ref) {
        return keys.has(ref) ? { value: keys.get(ref) } : undefined
      } } : undefined },
      on(event, listener) { listeners.set(event, listener); return () => listeners.delete(event) },
      emit(...event) { events.push(event) },
      effect,
      inject(_names, visit) {
        visit({ effect, settings: { configure() {} }, connection: { fetch: { register(route) {
          routes.set(route.path, route)
          return () => routes.delete(route.path)
        } } } })
      },
    }
    apply(ctx, config)
    assert.deepEqual([...routes.keys()].sort(), ['/api/openkodo/catalogue', '/api/openkodo/usage'])
    return {
      config, fixture, keys, adapter, events, directory, replacements, usageRequests, catalogueRequests, modelRequests,
      discover: () => discoveries.get(provider)({ provider }),
      async picker() { return (await adapter.listModels(provider)).map(model => model.id) },
      usage: (force, signal) => call(routes.get('/api/openkodo/usage'), { force }, signal),
      catalogue: (force = false) => call(routes.get('/api/openkodo/catalogue'), { force }),
      update: () => listeners.get('loader/volatile-update')(),
      credentialUpdated: ref => listeners.get('credentials/reference-updated')(ref),
      dispose: () => disposers.reverse().splice(0).forEach(dispose => dispose()),
    }
  }

  const host = mount()
  const publicModels = [
    { id: priced.code, name: priced.name, contextWindow: 1_000_000, maxTokens: 65_536, inputModalities: ['text', 'image'],
      cost: { input: 0.3, output: 1.2, cacheRead: 0.03, cacheWrite: 0 }, creditMultiplier: 1.5 },
    { id: bare.code, name: bare.name, contextWindow: 64_000, maxTokens: 8_192, inputModalities: ['text'], cost: null, creditMultiplier: null },
    { id: partial.code, name: partial.name, contextWindow: 64_000, maxTokens: 8_192, inputModalities: ['text'],
      cost: { input: 0, output: null, cacheRead: null, cacheWrite: null }, creditMultiplier: null },
  ]
  const catalogueValue = (accountStatus, availability, stale = false) => ({
    stale, accountStatus, models: publicModels.map(model => ({ ...model, availability })),
  })
  assert.deepEqual(await host.catalogue(), { ok: true, value: catalogueValue('missing-key', 'unknown') })
  assert.equal(new Headers(host.catalogueRequests[0].headers).has('authorization'), false)
  assert.deepEqual(await host.picker(), [], 'public prices alone do not populate the picker')
  assert.equal(host.modelRequests.length, 0, 'there is no unauthenticated /v1/models request')
  assert.deepEqual(host.directory[0][0].nativeAuth.env, [keyRef])

  host.keys.set(keyRef, 'host-test-old')
  host.credentialUpdated(keyRef)
  const liveCatalogue = await host.catalogue()
  assert.deepEqual(liveCatalogue, { ok: true, value: catalogueValue('ready', 'available') })
  assert.deepEqual(await host.picker(), [priced.code, bare.code, partial.code], 'empty allowlist lists all eligible account models, even without reasoning metadata')
  assert.ok(host.modelRequests.length > 0)
  assert.ok(host.modelRequests.every(request => request.headers.get('authorization') === 'Bearer host-test-old'))

  host.config.models = [bare.code]
  host.update()
  assert.deepEqual(await host.picker(), [bare.code])
  const beforeDiscovery = { public: host.catalogueRequests.length, account: host.modelRequests.length }
  assert.deepEqual(await host.discover(), publicModels.map(({ id, name, contextWindow, maxTokens, inputModalities }) => ({
    id, name, contextWindow, maxTokens, inputModalities,
  })))
  assert.equal(host.catalogueRequests.length, beforeDiscovery.public + 1, 'generic discovery forces the keyless catalogue')
  assert.equal(host.modelRequests.length, beforeDiscovery.account, 'generic discovery does not force the account catalogue')
  assert.deepEqual((await host.catalogue()).value.models, liveCatalogue.value.models, 'visibility does not filter the Settings catalogue')
  const hidden = await host.adapter.resolveModel(provider, priced.code)
  assert.equal(hidden.id, priced.code, 'visibility must not break existing sessions pinned to a hidden model')
  assert.equal(hidden.context.contextWindow, 1_000_000)
  assert.equal(host.replacements.length, 0, 'model selection alone does not replace the credential directory')
  host.config.models = ['not-in-catalogue']
  host.update()
  assert.deepEqual(await host.picker(), [], 'an explicit allowlist with no matches lists nothing')
  host.config.models = []
  host.update()
  assert.deepEqual(await host.picker(), [priced.code, bare.code, partial.code])

  const defaultModels = host.fixture.models
  const accountID = 'private-chat', streamID = 'private-stream-text'
  const publicAccountRows = [priced.code, bare.code, partial.code].map(id => ({ id, object: 'model' }))
  const textStreaming = { architecture: { output_modalities: ['text'] }, supported_parameters: ['stream'] }
  host.fixture.models = () => Response.json({ data: [
    ...publicAccountRows,
    { id: accountID, kind: 'chat', name: 'Private chat', context_length: 32_000, max_completion_tokens: 4_000, internal: 'private upstream metadata' },
    { id: streamID, ...textStreaming },
    { id: 'private-embedding', ...textStreaming, supported_parameters: ['stream', 'dimensions'] },
    { id: 'private-video', ...textStreaming, kind: 'video' },
    { id: 'private-opaque', object: 'model' },
  ] })
  const accountCatalogue = (await host.catalogue(true)).value
  assert.deepEqual(accountCatalogue.models.slice(0, publicModels.length), liveCatalogue.value.models)
  assert.deepEqual(accountCatalogue.models.slice(publicModels.length).map(({ id, availability }) => [id, availability]), [
    [accountID, 'available'],
  ], 'Settings includes account-only rows only with clear chat evidence')
  assert.deepEqual(accountCatalogue.models.find(model => model.id === accountID), {
    id: accountID, name: 'Private chat', contextWindow: 32_000, maxTokens: 4_000, inputModalities: ['text'],
    cost: null, creditMultiplier: null, availability: 'available',
  }, 'account-only rows expose descriptors, not raw metadata or invented prices')
  assert.deepEqual(await host.picker(), [priced.code, bare.code, partial.code, accountID])
  const accountChat = await host.adapter.resolveModel(provider, accountID)
  assert.equal(accountChat.context.contextWindow, 32_000)
  assert.equal(Object.hasOwn(accountChat, 'reasoning'), false)
  assert.deepEqual((await host.discover()).map(model => model.id), [priced.code, bare.code, partial.code], 'generic discovery does not expose account-only IDs')
  host.config.models = [accountID, 'private-opaque']
  host.update()
  assert.deepEqual(await host.picker(), [accountID], 'the allowlist applies without overriding chat eligibility')
  host.config.models = []
  host.update()
  host.fixture.models = defaultModels

  // Bad catalogue data preserves fetched rows, including when the last good
  // result was empty. A valid empty response actually removes prior models.
  host.fixture.catalogue = () => Response.json({ models: [{ kind: 'chat', code: '' }] })
  assert.deepEqual(await host.catalogue(true), { ok: true, value: { ...liveCatalogue.value, stale: true } })
  assert.deepEqual(await host.picker(), [priced.code, bare.code, partial.code])
  host.fixture.catalogue = () => Response.json({ models: [] })
  assert.deepEqual(await host.catalogue(true), { ok: true, value: { models: [], stale: false, accountStatus: 'ready' } })
  assert.deepEqual(await host.picker(), [])
  host.fixture.catalogue = () => Response.json({ wrong: [] })
  assert.deepEqual(await host.catalogue(true), { ok: true, value: { models: [], stale: true, accountStatus: 'ready' } })

  // Cache + credential directory changes: force is fresh, and even an upstream
  // that ignores abort cannot return a successful old-key snapshot afterwards.
  assert.equal((await host.usage(false)).value.remainingUsd, 1)
  assert.equal((await host.usage(false)).value.remainingUsd, 1)
  assert.equal(host.usageRequests.length, 1)
  assert.equal((await host.usage(true)).value.remainingUsd, 2)
  const oldReply = deferred(), oldStarted = deferred()
  const defaultUsage = host.fixture.usage
  host.fixture.usage = init => { oldStarted.resolve(init); return oldReply.promise }
  const oldKeyRequest = host.usage(true)
  const oldInit = await within(oldStarted.promise, 'old-key request did not start')
  assert.equal(oldInit.headers.authorization, 'Bearer host-test-old')
  host.fixture.usage = defaultUsage
  host.keys.set(keyRef, 'host-test-replaced')
  host.credentialUpdated(keyRef)
  assert.equal(oldInit.signal.aborted, true)
  assert.equal((await host.usage(false)).value.remainingUsd, 4)
  assert.equal(host.usageRequests.at(-1).headers.authorization, 'Bearer host-test-replaced')
  oldReply.resolve(Response.json(usageBody(99)))
  assert.equal((await oldKeyRequest).ok, false)
  assert.equal((await host.usage(false)).value.remainingUsd, 4)
  assert.equal(host.usageRequests.length, 4)

  const nextKeyRef = 'OPENKODO_HOST_REGRESSION_NEXT_KEY'
  host.keys.set(nextKeyRef, 'host-test-new-ref')
  host.config.apiKeyEnv = nextKeyRef
  host.update()
  assert.deepEqual(host.replacements.map(entries => entries[0].nativeAuth.env), [[nextKeyRef]])
  assert.equal((await host.usage(false)).value.remainingUsd, 5)
  assert.equal(host.usageRequests.at(-1).headers.authorization, 'Bearer host-test-new-ref')
  host.dispose()

  const shared = mount()
  shared.keys.set(keyRef, 'shared-test')
  const sharedReply = deferred(), sharedStarted = deferred()
  shared.fixture.usage = init => { sharedStarted.resolve(init); return sharedReply.promise }
  const controller = new AbortController()
  const cancelled = shared.usage(false, controller.signal)
  const sharedInit = await within(sharedStarted.promise, 'shared usage request did not start')
  const other = shared.usage(false)
  await tick()
  assert.equal(shared.usageRequests.length, 1, 'concurrent ordinary callers share the read')
  controller.abort()
  const cancelledResult = await within(cancelled, 'caller abort did not settle independently')
  assert.equal(cancelledResult.error?.code, 'REQUEST_ABORTED')
  assert.equal(sharedInit.signal.aborted, false, 'one caller must not abort the shared fetch')
  sharedReply.resolve(Response.json(usageBody(71)))
  assert.equal((await other).value.remainingUsd, 71)
  assert.equal((await shared.usage(false)).value.remainingUsd, 71)
  shared.dispose()

  // First-load failure must not pass boot fallbacks off as a fetched catalogue.
  const fallbackId = 'deepseek-v4.1-flash-1017'
  const fallback = mount({
    overrides: { models: [fallbackId, 'gpt-6.2-sol'] },
    key: 'host-test-fallback',
    stubCatalogue: () => Response.json({ models: [null] }),
    stubModels: () => modelList(fallbackId),
  })
  const noCatalogue = await fallback.catalogue(true)
  assert.ok(noCatalogue.ok)
  assert.equal(noCatalogue.value.publicUnavailable, true)
  assert.equal(noCatalogue.value.stale, false)
  assert.equal(noCatalogue.value.accountStatus, 'ready')
  assert.deepEqual(noCatalogue.value.models.map(({ id, cost, availability }) => [id, cost, availability]), [[fallbackId, null, 'available']])
  await assert.rejects(fallback.discover(), { code: 'CATALOGUE_UNAVAILABLE' })
  assert.deepEqual(await fallback.picker(), [fallbackId], 'only account-listed fallback IDs can populate the picker offline')
  assert.equal((await fallback.adapter.resolveModel(provider, 'gpt-6.2-sol')).id, 'gpt-6.2-sol', 'direct fallback resolution does not require picker membership')
  fallback.dispose()

  // The parsed Cordis config contains volatile reference cells, not bare values.
  const parsedConfig = Config({ apiKeyEnv: keyRef, baseURL, catalogURL, usageURL, models: [priced.code] })
  assert.equal(typeof parsedConfig.models.get, 'function')
  const parsed = mount({ parsedConfig, key: 'host-test-parsed' })
  assert.equal((await parsed.catalogue()).ok, true)
  assert.deepEqual(await parsed.picker(), [priced.code])
  const lateStarted = deferred(), lateReply = deferred()
  parsed.fixture.catalogue = init => { lateStarted.resolve(init); return lateReply.promise }
  const late = parsed.catalogue(true)
  const lateInit = await within(lateStarted.promise, 'late catalogue request did not start')
  const publicationCount = parsed.events.filter(event => event[0] === 'llm/models-updated').length
  parsed.dispose()
  assert.equal(lateInit.signal.aborted, true)
  lateReply.resolve(Response.json({ models: [{ ...priced, code: 'late-model' }] }))
  await within(late, 'disposed catalogue request did not settle')
  await tick() // Flush the late upstream response even if disposal detached the caller first.
  assert.equal(parsed.events.filter(event => event[0] === 'llm/models-updated').length, publicationCount, 'disposed host must not publish a late reply')
} finally {
  globalThis.fetch = originalFetch
}

console.log('host regressions: volatile settings; sanitized usage; streaming RPC bounds; independent abort and key generations; authenticated picker and catalogue cache; disposal — OK')
