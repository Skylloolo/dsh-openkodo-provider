/** Source/manifest checks only. No evaluation of the client or synthetic UI. */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const read = path => readFile(new URL(path, import.meta.url), 'utf8')
const source = await read('../lib/client.js')
const manifest = JSON.parse(await read('../package.json'))
const placeholders = value => [...new Set(Array.from(value.matchAll(/\{([a-zA-Z]+)\}/g), match => match[1]))].sort()
function copy(lang) {
  const marker = `const ${lang} = {`
  const start = source.indexOf(marker)
  const end = source.indexOf('\n    }', start)
  assert.ok(start >= 0 && end > start, `${lang} locale block`)
  const values = new Map()
  for (const [, key, text] of source.slice(start, end).matchAll(/\b(\w+):\s*'((?:[^'\\]|\\.)*)'/g)) {
    assert.ok(!values.has(key), `${lang} has duplicate locale key ${key}`)
    values.set(key, text)
  }
  return values
}
const en = copy('en'), zh = copy('zh')
assert.deepEqual([...en.keys()].sort(), [...zh.keys()].sort())
const used = new Set(Array.from(source.matchAll(/\bt\('([a-zA-Z0-9]+)'/g), match => match[1]))
for (const key of used) assert.ok(en.has(key), `Missing copied string: ${key}`)
for (const [key, text] of en) assert.deepEqual(placeholders(text), placeholders(zh.get(key)), key)

assert.match(source, /\.ok-input:focus-visible/)
assert.match(source, /@container openkodo \(max-width: 560px\)/)
assert.match(source, /@media \(prefers-reduced-motion: reduce\)/)
assert.match(source, /role: 'progressbar'/)
assert.doesNotMatch(source, /h\((?:RouteCard|CatalogueCard)\b/)
assert.match(source, /useRpcSnapshot\(ctx, 'openkodo\/usage'/)
assert.match(source, /useRpcSnapshot\(ctx, 'openkodo\/catalogue'/)
assert.match(source, /rpc\.call\('\/api', method, \{ force \}, controller\.signal\)/)
assert.doesNotMatch(source, /discoverModels\(/, 'generic discovery would strip rate fields')
assert.match(source, /formatRate\(model\.cost\?\.\[field\]\)/)
assert.match(source, /const allowanceText = new Intl\.NumberFormat\(undefined, \{ style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2, maximumFractionDigits: 6 \}\)/)
assert.deepEqual([...source.matchAll(/allowanceText\.format\(([^)]+)\)/g)].map(match => match[1]).sort(), [
  'account.includedUsd', 'account.remainingUsd', 'account.usedUsd', 'window.limit', 'window.remaining', 'window.used',
])
assert.match(en.get('usageSubtitle'), /\$.*not your wallet balance/)
assert.match(zh.get('usageSubtitle'), /\$.*不是钱包余额/)
assert.match(source, /checked \? h\(ModelWindow/)
assert.match(source, /form\.mutate\(\[\{ op: 'set', path: \['models'\], value: draft\.ids \}\], draft\.revision\)/)
assert.match(source, /info\.source === 'file'/)
assert.match(source, /updatedRef === ref\b/)
assert.match(source, /validUsage, canLoadAccount/)
assert.match(source, /validCatalogue, canLoadAccount/)
assert.match(source, /if \(!catalogue\.busy\) void loadCatalogue\(true\)/)
assert.match(source, /if \(request\.followUp\) void load\(\)/)
assert.match(source, /catalogue\.value\?\.publicUnavailable === true/)
assert.match(source, /model\.availability === 'available'/)
assert.match(source, /'remote\.credentials'/)
assert.match(source, /ctx\.locale\.register\(LOCALE_NS, \{ en, zh \}\)/)
assert.equal(manifest.dsh.client.platform, 'web')
assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-connection'))
assert.equal(manifest.exports['./client'], './lib/client.js')
assert.match(await read('../cordis.patch.yml'), /id: openkodo\s+name: dsh-openkodo/)
for (const lang of ['en', 'zh']) {
  const { meta } = JSON.parse(await read(`../locale/${lang}.json`))
  assert.equal(meta.title, 'OpenKodo')
  assert.ok((await read(`../${meta.detail}`)).includes('preview.svg'))
}
console.log(`Static review: ${en.size} matched translation keys, RPCs, applicable Host mutations, UX and bundle metadata — OK`)
