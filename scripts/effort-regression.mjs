/** Real OpenKodo apply + PiAiAdapter; only Host registration and HTTP are stubbed. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PiAiAdapter } from '@deepseek-ai/dsh-llm-pi-ai'
import { apply, name } from '../lib/index.js'

const baseURL = 'https://gateway.openkodo.invalid/v1'
const modelsURL = `${baseURL}/models`
const chatURL = `${baseURL}/chat/completions`
const catalogURL = 'https://catalogue.openkodo.invalid/api/public/models'
const keyRef = 'OPENKODO_EFFORT_REGRESSION_KEY'
const keyA = 'synthetic-effort-key-a'
const keyB = 'synthetic-effort-key-b'
const deepseek = 'deepseek-v4.1-flash-1017'
const gpt = 'gpt-6.2-sol'
const unverified = 'deepseek-v4-pro-0813'
const deepseekLevels = ['off', 'low', 'high', 'max']
const gptLevels = ['low', 'medium', 'high']
const advertised = (id, efforts) => ({ id, object: 'model', supported_parameters: ['reasoning_effort'], reasoning_efforts: efforts })
const modelList = (...data) => Response.json({ object: 'list', data })
const verified = () => modelList(
  advertised(deepseek, ['none', 'low', 'high', 'max']),
  advertised(gpt, ['low', 'medium', 'high']),
  advertised(`${unverified}-sibling`, ['low', 'high']),
)
const publicCatalogue = () => Response.json({ models: [deepseek, gpt, unverified].map(code => ({
  kind: 'chat', code, is_active: true,
  // Deliberately misleading: public pricing rows are not capability evidence.
  supported_parameters: ['reasoning_effort'], reasoning_efforts: ['none', 'medium', 'xhigh'],
})) })

function sseAnswer(model) {
  const frame = (delta, finish_reason = null) => `data: ${JSON.stringify({
    id: 'chatcmpl-effort-fixture', object: 'chat.completion.chunk', created: 1, model,
    choices: [{ index: 0, delta, finish_reason }],
  })}\n\n`
  const encoder = new TextEncoder()
  return new Response(new ReadableStream({ start(controller) {
    for (const event of [frame({ role: 'assistant', content: 'O' }), frame({ content: 'K' }), frame({}, 'stop'), 'data: [DONE]\n\n']) {
      controller.enqueue(encoder.encode(event))
    }
    controller.close()
  } }), { headers: { 'content-type': 'text/event-stream' } })
}

async function withHost({ key, answerModels = verified, answerCatalogue = publicCatalogue, ...overrides }, run) {
  const originalFetch = globalThis.fetch
  const disposers = [], listeners = new Map(), discoveries = new Map(), routes = new Map()
  const publicRequests = [], modelRequests = [], chats = [], unexpected = [], events = []
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init)
    switch (request.url) {
      case catalogURL:
        publicRequests.push(request)
        return answerCatalogue(request)
      case modelsURL:
        modelRequests.push(request)
        return answerModels(request)
      case chatURL: {
        const body = await request.json()
        chats.push({ request, body })
        return sseAnswer(body.model)
      }
      default:
        unexpected.push([request.method, request.url])
        throw new Error('Unexpected URL in offline effort regression')
    }
  }
  const effect = fn => {
    const dispose = fn()
    if (typeof dispose === 'function') disposers.push(dispose)
    return dispose
  }
  let adapter
  const ctx = {
    fiber: { entry: { options: { id: name } } },
    llm: {
      registerConfigurableProviders() {},
      registerModelDiscovery(id, discover) { discoveries.set(id, discover) },
      registerAdapter(providers, value) {
        assert.deepEqual(providers, [name])
        adapter = value
      },
    },
    get(service) {
      if (service === 'credentials') return { async resolve(ref) {
        return ref === keyRef && key !== undefined ? { value: key } : undefined
      } }
    },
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
  try {
    apply(ctx, { apiKeyEnv: keyRef, baseURL, catalogURL, ...overrides })
    assert.ok(adapter instanceof PiAiAdapter)
    // Wait for real public discovery without opening the authenticated route.
    await discoveries.get(name)({ provider: name })
    const route = routes.get('/api/openkodo/catalogue')
    assert.ok(route)
    let sequence = 0
    await run({
      adapter, publicRequests, modelRequests, chats, events,
      async catalogue(force = false) {
        const rpcId = `effort-${++sequence}`
        const response = await route.fetch(new Request(`http://dsh.invalid${route.path}`, {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ type: 'client-request', rpcId, method: 'openkodo/catalogue', payload: { force } }),
        }))
        assert.equal(response.status, 200)
        const { type, rpcId: receivedId, result } = await response.json()
        assert.equal(type, 'server-response')
        assert.equal(receivedId, rpcId)
        assert.equal(result.ok, true, JSON.stringify(result.error))
        return result.value
      },
      async picker() { return (await adapter.listModels(name)).map(model => model.id) },
      replaceKey(next) {
        key = next
        listeners.get('credentials/reference-updated')(keyRef)
      },
    })
    assert.deepEqual(unexpected, [], 'requests may only target the configured fixture endpoints')
    assert.ok(publicRequests.length > 0)
    assert.ok(publicRequests.every(request => !request.headers.has('authorization')), 'the public catalogue must be keyless')
    for (const request of modelRequests) {
      assert.equal(request.method, 'GET')
      assert.equal(request.cache, 'no-store', 'authenticated model metadata must not be HTTP cached')
      assert.equal(request.redirect, 'error', 'metadata fetch must not follow redirects with a key')
      assert.ok([keyA, keyB].some(key => request.headers.get('authorization') === `Bearer ${key}`), 'metadata must use a synthetic bearer key')
    }
  } finally {
    for (const dispose of disposers.reverse()) dispose()
    globalThis.fetch = originalFetch
  }
}

function assertEfforts(model, id, levels) {
  assert.equal(model.provider, name)
  assert.equal(model.id, id)
  if (levels.length === 0) {
    assert.equal(Object.hasOwn(model, 'reasoning'), false, `${id} must not advertise unverified efforts`)
  } else {
    assert.deepEqual(model.reasoning, { efforts: levels.map(level => ({ id: level, name: level[0].toUpperCase() + level.slice(1) })) })
  }
}

async function assertRoute(adapter, id, levels) {
  assertEfforts(await adapter.resolveModel(name, id), id, levels)
  const call = await adapter.prepareCall(name, id)
  assertEfforts(call.model, id, levels)
  return call
}

function options(model, prompt, reasoningEffort) {
  return {
    provider: name, model, messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
    system: [], tools: [], maxTokens: 128, signal: AbortSignal.timeout(2_000),
    ...(reasoningEffort === undefined ? {} : { reasoningEffort }),
  }
}

async function readStream(stream) {
  let text = '', finish
  for await (const chunk of stream) {
    if (chunk.type === 'text-delta') text += chunk.delta ?? chunk.text ?? ''
    if (chunk.type === 'finish') finish = chunk.reason?.kind
  }
  return { text, finish }
}

function assertWire({ request, body }, id, effort) {
  assert.equal(request.method, 'POST')
  assert.ok(request.headers.get('authorization') === `Bearer ${keyA}`, 'chat must use the synthetic bearer key')
  assert.equal(body.model, id)
  assert.equal(body.stream, true)
  if (effort === undefined) assert.equal(Object.hasOwn(body, 'reasoning_effort'), false, 'default effort must be absent, not none or null')
  else assert.equal(body.reasoning_effort, effort)
}

test('missing key: fallback and public catalogue do not advertise efforts or fetch metadata', async () => {
  await withHost({}, async ({ adapter, modelRequests, picker, catalogue }) => {
    const dto = await catalogue(true)
    assert.equal(dto.accountStatus, 'missing-key')
    assert.deepEqual(dto.models.map(model => model.availability), ['unknown', 'unknown', 'unknown'])
    assert.deepEqual(await picker(), [])
    for (const id of [deepseek, gpt, unverified]) await assertRoute(adapter, id, [])
    await assert.rejects(readStream(adapter.stream(options(deepseek, 'guest'))), { code: 'MISSING_CREDENTIAL' })
    assert.equal(modelRequests.length, 0, 'missing credentials must never trigger a guest /v1/models request')
  })
})

test('authenticated capabilities and real SSE requests use the exact per-model efforts', async () => {
  await withHost({ key: keyA }, async ({ adapter, modelRequests, chats }) => {
    const deepseekCall = await assertRoute(adapter, deepseek, deepseekLevels)
    const gptCall = await assertRoute(adapter, gpt, gptLevels)
    const unverifiedCall = await assertRoute(adapter, unverified, [])
    assert.ok(modelRequests.length > 0, 'expected authenticated metadata from configured /v1/models')
    for (const [call, id, effort, wire] of [
      [deepseekCall, deepseek, 'low', 'low'], [deepseekCall, deepseek, 'high', 'high'],
      [deepseekCall, deepseek, 'max', 'max'], [deepseekCall, deepseek, 'off', 'none'],
      [adapter, deepseek, 'off', 'none'], [deepseekCall, deepseek, undefined, undefined],
      [gptCall, gpt, 'low', 'low'],
      [adapter, gpt, 'medium', 'medium'], [gptCall, gpt, 'high', 'high'],
      [gptCall, gpt, undefined, undefined], [unverifiedCall, unverified, undefined, undefined],
    ]) {
      const sent = chats.length
      assert.deepEqual(await readStream(call.stream(options(id, 'Reply with OK.', effort))), { text: 'OK', finish: 'stop' })
      assert.equal(chats.length, sent + 1)
      assertWire(chats.at(-1), id, wire)
    }

    // Interleave a prepared off request and a direct default request for the same model.
    const sent = chats.length
    const offPrompt = 'Explicit off', defaultPrompt = 'Provider default'
    const answers = await Promise.all([
      readStream(deepseekCall.stream(options(deepseek, offPrompt, 'off'))),
      readStream(adapter.stream(options(deepseek, defaultPrompt))),
    ])
    assert.deepEqual(answers, Array.from({ length: 2 }, () => ({ text: 'OK', finish: 'stop' })))
    assert.equal(chats.length, sent + 2)
    const promptOf = (chat) => {
      const content = chat.body.messages.at(-1).content
      return typeof content === 'string' ? content : content.map(part => part.text ?? '').join('')
    }
    const byPrompt = new Map(chats.slice(sent).map(chat => [promptOf(chat), chat]))
    assertWire(byPrompt.get(offPrompt), deepseek, 'none')
    assertWire(byPrompt.get(defaultPrompt), deepseek, undefined)

    for (const [call, id, effort] of [
      [deepseekCall, deepseek, 'medium'], [deepseekCall, deepseek, 'minimal'], [deepseekCall, deepseek, 'xhigh'],
      [gptCall, gpt, 'off'], [adapter, gpt, 'max'], [unverifiedCall, unverified, 'low'],
    ]) await assert.rejects(readStream(call.stream(options(id, 'Must not send.', effort))), { code: 'UNSUPPORTED_REASONING_EFFORT' })
    assert.equal(chats.length, sent + 2, 'unsupported efforts must be rejected before sending chat')
  })
})

test('rotated or removed credentials cannot reuse the previous account metadata', async () => {
  await withHost({ key: keyA, answerModels(request) {
    return request.headers.get('authorization') === `Bearer ${keyA}` ? verified() : new Response(null, { status: 401 })
  } }, async ({ adapter, modelRequests, replaceKey }) => {
    await assertRoute(adapter, deepseek, deepseekLevels)
    replaceKey(keyB)
    await assertRoute(adapter, deepseek, [])
    assert.ok(modelRequests.some(request => request.headers.get('authorization') === `Bearer ${keyB}`), 'replacement key must have its own metadata lookup')
    replaceKey(keyA)
    await assertRoute(adapter, deepseek, deepseekLevels)
    replaceKey(undefined)
    const sent = modelRequests.length
    await assertRoute(adapter, deepseek, [])
    assert.equal(modelRequests.length, sent, 'removal must not refetch with a stale key or anonymously')
  })
})

async function within(promise, message) {
  let timer
  try {
    return await Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), 2_000) })])
  } finally { clearTimeout(timer) }
}

test('Settings refresh synchronizes membership and effort, even when public rows are unchanged', async () => {
  let accountReply = () => verified()
  let publicOffline = false
  await withHost({
    key: keyA,
    answerModels: () => accountReply(),
    answerCatalogue: () => {
      if (publicOffline) throw new TypeError('synthetic public network outage')
      return publicCatalogue()
    },
  }, async ({ adapter, catalogue, picker, publicRequests, modelRequests, events, replaceKey }) => {
    const counts = () => [publicRequests.length, modelRequests.length]
    const publications = () => events.filter(([event, provider]) => event === 'llm/models-updated' && provider === name).length
    const initial = await catalogue(true)
    const prices = initial.models.map(({ availability, ...row }) => row)
    assert.deepEqual(prices.map(model => model.id), [deepseek, gpt, unverified])
    const assertSnapshot = (dto, status, availability) => {
      assert.equal(dto.accountStatus, status)
      assert.deepEqual(dto.models.map(model => model.availability), availability)
      assert.deepEqual(dto.models.map(({ availability, ...row }) => row), prices, 'account changes must not rewrite public pricing rows')
    }
    const refresh = async () => {
      const before = counts()
      const dto = await catalogue(true)
      assert.deepEqual(counts(), before.map(count => count + 1), 'Settings refresh bypasses both TTLs')
      return dto
    }
    assert.equal(initial.stale, false)
    assertSnapshot(initial, 'ready', ['available', 'available', 'unavailable'])
    assert.deepEqual(await picker(), [deepseek, gpt], 'effort-bearing unknown IDs are not enough to establish chat eligibility')
    await assertRoute(adapter, deepseek, deepseekLevels)

    const accountStarted = Promise.withResolvers(), accountReplyGate = Promise.withResolvers()
    const nextAccount = (effort) => modelList(advertised(gpt, [effort]), { id: unverified, object: 'model' })
    accountReply = () => { accountStarted.resolve(); return accountReplyGate.promise }
    const cachedAt = counts()
    assert.deepEqual(await catalogue(), initial)
    assert.deepEqual(counts(), cachedAt, 'ordinary Settings reads use current snapshots')
    const previousPublications = publications()
    let completed = false
    const pending = refresh().finally(() => { completed = true })
    try {
      await within(Promise.race([accountStarted.promise, pending]), 'Settings force did not start an authenticated request')
      await new Promise(resolve => setImmediate(resolve))
      assert.equal(completed, false, 'the Settings response must wait for authenticated discovery')
    } finally {
      accountReplyGate.resolve(nextAccount('medium'))
      // Always settle the route before restoring global fetch, even if the assertion failed.
      await within(pending, 'Settings force did not settle after account discovery replied')
    }
    const changed = await pending
    assert.equal(changed.stale, false)
    assertSnapshot(changed, 'ready', ['unavailable', 'available', 'available'])
    assert.ok(publications() > previousPublications, 'membership changes publish even without public catalogue changes')
    assert.deepEqual(await picker(), [gpt, unverified], 'a listed model with no effort evidence is still selectable')
    await assertRoute(adapter, gpt, ['medium'])
    await assertRoute(adapter, deepseek, []) // A formerly selectable model can still resolve directly.
    await assertRoute(adapter, unverified, [])

    accountReply = () => nextAccount('high')
    const beforeEffortChange = publications()
    assert.deepEqual(await refresh(), changed, 'an effort-only change does not alter the Settings public DTO')
    assert.ok(publications() > beforeEffortChange, 'effort changes publish even without membership or pricing changes')
    await assertRoute(adapter, gpt, ['high'])

    publicOffline = true
    accountReply = () => { throw new TypeError('synthetic account network outage') }
    const offline = await refresh()
    assert.equal(offline.stale, true)
    assertSnapshot(offline, 'stale', ['unavailable', 'available', 'available'])
    assert.deepEqual(await picker(), [gpt, unverified], 'offline refresh retains known same-key account eligibility')
    await assertRoute(adapter, gpt, ['high'])

    publicOffline = false
    for (const status of [401, 403]) {
      accountReply = () => new Response('private upstream failure', { status })
      const denied = await refresh()
      assert.equal(denied.stale, false)
      assertSnapshot(denied, 'unauthorized', ['unknown', 'unknown', 'unknown'])
      assert.deepEqual(await picker(), [], `${status} clears the account picker`)
      await assertRoute(adapter, gpt, [])
      accountReply = () => verified()
      assert.deepEqual(await refresh(), initial, `${status} does not block a forced recovery for the same key`)
      assert.deepEqual(await picker(), [deepseek, gpt])
    }

    accountReply = () => modelList()
    assertSnapshot(await refresh(), 'ready', ['unavailable', 'unavailable', 'unavailable'])
    assert.deepEqual(await picker(), [], 'successful empty account catalogue clears the picker')
    await assertRoute(adapter, deepseek, [])
    accountReply = () => new Response(null, { status: 503 })
    assertSnapshot(await refresh(), 'stale', ['unavailable', 'unavailable', 'unavailable'])
    assert.deepEqual(await picker(), [], 'a successful empty result is a valid stale snapshot')
    accountReply = () => verified()
    assert.deepEqual(await refresh(), initial)
    assert.deepEqual(await picker(), [deepseek, gpt], 'forced refresh rediscovers reappearing models before retry TTL')
    await assertRoute(adapter, deepseek, deepseekLevels)

    accountReply = () => new Response(null, { status: 503 })
    replaceKey(keyB)
    assertSnapshot(await catalogue(true), 'unavailable', ['unknown', 'unknown', 'unknown'])
    assert.equal(modelRequests.at(-1).headers.get('authorization'), `Bearer ${keyB}`)
    assert.deepEqual(await picker(), [], 'an unavailable replacement key cannot inherit old account IDs')
    await assertRoute(adapter, deepseek, [])
  })
})

test('untyped video masquerading as text does not enter the chat picker', async () => {
  const accountOnlyChat = 'new-chat', video = 'viduq3-fixture'
  await withHost({ key: keyA, answerModels: () => modelList(
    { id: video, object: 'model', architecture: { input_modalities: ['text'], output_modalities: ['text'], modality: 'text->text' },
      supported_parameters: ['stream', 'max_tokens', 'temperature', 'top_p'] },
    { id: accountOnlyChat, object: 'model', kind: 'chat' },
  ) }, async ({ adapter, catalogue, picker }) => {
    const dto = await catalogue(true)
    assert.equal(dto.accountStatus, 'ready')
    assert.ok(!dto.models.some(model => model.id === video))
    assert.equal(dto.models.find(model => model.id === accountOnlyChat)?.availability, 'available')
    assert.deepEqual(await picker(), [accountOnlyChat])
    await assertRoute(adapter, accountOnlyChat, [])
  })
})

test('an in-flight old-key reply cannot republish stale effort metadata', async () => {
  const oldStarted = Promise.withResolvers(), oldReply = Promise.withResolvers()
  await withHost({ key: keyA, answerModels(request) {
    if (request.headers.get('authorization') !== `Bearer ${keyA}`) return modelList(advertised(deepseek, ['low']))
    oldStarted.resolve(request)
    return oldReply.promise // Intentionally ignore cancellation upstream.
  } }, async ({ adapter, picker, replaceKey }) => {
    const pending = adapter.resolveModel(name, deepseek).then(model => ({ model }), error => ({ error }))
    const oldRequest = await within(oldStarted.promise, 'old-key metadata request did not start')
    try {
      replaceKey(keyB)
      await within(assertRoute(adapter, deepseek, ['low']), 'replacement key waited on an old-key request')
    } finally {
      oldReply.resolve(verified())
    }
    const outcome = await within(pending, 'old-key resolve did not settle')
    if (outcome.model) assert.ok(!outcome.model.reasoning?.efforts.some(effort => effort.id === 'max'), 'an old-key caller must not see late account metadata')
    await new Promise(resolve => setImmediate(resolve))
    await assertRoute(adapter, deepseek, ['low'])
    assert.deepEqual(await picker(), [deepseek], 'a late old-key result cannot republish old account IDs')
    assert.equal(oldRequest.signal.aborted, true)
  })
})

test('metadata discovery will not send credentials to a plaintext base', async () => {
  await withHost({ key: keyA, baseURL: baseURL.replace('https:', 'http:') }, async ({ adapter, modelRequests }) => {
    await assertRoute(adapter, deepseek, [])
    assert.equal(modelRequests.length, 0)
  })
})
