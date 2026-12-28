// Host behaviour baseline for dsh-skin-silver-wolf-topic v2.1.0 (lib/index.js).
// Every test drives apply(ctx) through fake ctx / webServer / pluginManager and a
// throw-away profile directory under os.tmpdir(). Manager handlers now receive a
// third `peer` argument (owner principal required) and read request bodies via
// EventEmitter events; both are provided by tests/helpers.mjs.
//
// Tests that mutate profile state (activate/uninstall) always use a fresh tmp
// profile via fresh(t) so the shared read-only fixture never leaks state.
import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { apply } from './plugin-entry.mjs'
import {
  ASSET_ROUTE,
  HOST,
  MANAGER_ID,
  MANAGER_PACKAGE,
  MANAGER_ROUTE,
  MAX_JSON_BYTES,
  OFFICIAL_ID,
  PLUGIN_DIR,
  SAME_ORIGIN,
  STATE_FILE_NAME,
  TESTS_DIR,
  WORKSPACE_DIR,
  baseBundles,
  bundlesWithEnabled,
  bundlesWithOnly,
  createBlankProfile,
  createHarness,
  createProfileFixture,
  managerOnlyBundles,
  pngBytes,
} from './helpers.mjs'

const fixture = createProfileFixture()

before(() => {})

after(() => {
  fixture.cleanup()
})

/** Boot the host against the shared read-only fixture. */
function boot(extra = {}) {
  const h = createHarness({ profileDir: fixture.root, ...extra })
  apply(h.ctx)
  return h
}

/** Boot the host against a brand-new tmp profile (for mutating tests). */
function fresh(t, extra = {}) {
  const profile = createProfileFixture({ heavyPreviews: false })
  t.after(() => profile.cleanup())
  const h = createHarness({ profileDir: profile.root, ...extra })
  apply(h.ctx)
  return { profile, h }
}

function post(h, route, body, opts = {}) {
  const { headers, ...rest } = opts
  return h.request({
    method: 'POST',
    url: `${MANAGER_ROUTE}/${route}`,
    headers: { 'content-type': 'application/json', ...(headers || {}) },
    body: typeof body === 'string' || body === undefined ? body : JSON.stringify(body),
    ...rest,
  })
}

function get(h, route, opts = {}) {
  return h.request({ method: 'GET', url: `${MANAGER_ROUTE}/${route}`, ...opts })
}

const sha256Etag = (bytes) => `"${createHash('sha256').update(bytes).digest('hex').slice(0, 24)}"`
const fixtureBytes = (...parts) => readFileSync(path.join(fixture.nodeModules, ...parts))
const fixtureFile = (...parts) => path.join(fixture.nodeModules, ...parts)

// ---------------------------------------------------------------------------
// Route registration / lifecycle
// ---------------------------------------------------------------------------
describe('route registration', () => {
  test('apply registers the asset prefix and the manager prefix via ctx.inject + ctx.effect', () => {
    const h = boot()
    assert.deepEqual(h.log.injectCalls, [['webServer'], ['webServer', 'pluginManager']])
    assert.deepEqual(
      h.log.registers.map((r) => r.path),
      [ASSET_ROUTE, MANAGER_ROUTE],
    )
    assert.deepEqual(h.log.registers.map((r) => r.kind), ['prefix', 'prefix'])
    assert.equal(h.log.effects.length, 2)
    assert.equal(h.log.effects[0].label, 'ui-skin-silver-wolf: packaged stylesheet and artwork')
    assert.equal(h.log.effects[1].label, 'ui-skin-silver-wolf: bundled multi-skin manager API')
  })

  test('disposing both effects unregisters both routes', () => {
    const h = boot()
    assert.equal(h.routes.size, 2)
    for (const { dispose } of h.log.effects) assert.equal(typeof dispose, 'function')
    for (const { dispose } of h.log.effects) dispose()
    assert.equal(h.routes.size, 0)
    assert.deepEqual(h.log.unregisters.sort(), [MANAGER_ROUTE, ASSET_ROUTE].sort())
  })

  test('without webServer nothing is registered and apply does not throw', () => {
    const h = boot({ includeWebServer: false })
    assert.equal(h.routes.size, 0)
    assert.deepEqual(h.log.injectCalls, [['webServer'], ['webServer', 'pluginManager']])
  })

  test('without pluginManager only the asset route is registered', () => {
    const h = boot({ includePluginManager: false })
    assert.deepEqual([...h.routes.keys()], [ASSET_ROUTE])
  })
})

// ---------------------------------------------------------------------------
// Asset route
// ---------------------------------------------------------------------------
const ASSET_FILES = [
  ['skin.css', 'text/css; charset=utf-8'],
  ['assets/silver-wolf-chat.webp', 'image/webp'],
  ['assets/silver-wolf-badge.png', 'image/png'],
  ['assets/icons/silver-wolf.png', 'image/png'],
  ['assets/hack/child_window_logo.png', 'image/png'],
  ['assets/hack/main_window_logo.svg', 'image/svg+xml'],
]
const IMMUTABLE = 'public, max-age=31536000, immutable'

describe('asset route', () => {
  test('GET serves every whitelisted asset unversioned with no-cache, content type, ETag and bytes', async () => {
    const h = boot()
    for (const [file, type] of ASSET_FILES) {
      const res = await h.request({ url: `${ASSET_ROUTE}/${file}` })
      const expected = readFileSync(path.join(PLUGIN_DIR, ...file.split('/')))
      assert.equal(res.statusCode, 200, file)
      assert.equal(res.headers['Content-Type'], type, file)
      assert.equal(res.headers['Cache-Control'], 'no-cache', file)
      assert.equal(res.headers['X-Content-Type-Options'], 'nosniff', file)
      assert.equal(res.headers.ETag, sha256Etag(expected), file)
      assert.equal(res.headers['Content-Length'], expected.length, file)
      assert.ok(Buffer.isBuffer(res.body), `${file} body must be a Buffer`)
      assert.ok(res.body.equals(expected), `${file} bytes must match the packaged file`)
    }
  })

  test('any ?v= query marks the asset immutable (empty, semver and arbitrary values)', async () => {
    const h = boot()
    for (const query of ['?v=2.1.0', '?v=', '?v=abc', '?v=1&x=2']) {
      const res = await h.request({ url: `${ASSET_ROUTE}/skin.css${query}` })
      assert.equal(res.statusCode, 200, query)
      assert.equal(res.headers['Cache-Control'], IMMUTABLE, query)
    }
    const png = await h.request({ url: `${ASSET_ROUTE}/assets/silver-wolf-badge.png?v=2.1.0` })
    assert.equal(png.headers['Cache-Control'], IMMUTABLE)
  })

  test('versioned and unversioned URLs share the same ETag and bytes', async () => {
    const h = boot()
    const plain = await h.request({ url: `${ASSET_ROUTE}/skin.css` })
    const versioned = await h.request({ url: `${ASSET_ROUTE}/skin.css?v=2.1.0` })
    assert.equal(versioned.headers.ETag, plain.headers.ETag)
    assert.ok(versioned.body.equals(plain.body))
  })

  test('HEAD returns 200 with headers and Content-Length but no body', async () => {
    const h = boot()
    const expected = readFileSync(path.join(PLUGIN_DIR, 'skin.css'))
    const res = await h.request({ method: 'HEAD', url: `${ASSET_ROUTE}/skin.css?v=2.1.0` })
    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['Content-Type'], 'text/css; charset=utf-8')
    assert.equal(res.headers['Content-Length'], expected.length)
    assert.equal(res.headers.ETag, sha256Etag(expected))
    assert.equal(res.headers['Cache-Control'], IMMUTABLE)
    assert.equal(res.body, undefined)
  })

  test('If-None-Match returns 304 (exact, weak, list and wildcard forms) and keeps the cache policy', async () => {
    const h = boot()
    const expected = readFileSync(path.join(PLUGIN_DIR, 'assets/silver-wolf-chat.webp'))
    const etag = sha256Etag(expected)
    for (const value of [etag, `W/${etag}`, `"other", ${etag}`, '*', ` ${etag} `]) {
      const res = await h.request({
        url: `${ASSET_ROUTE}/assets/silver-wolf-chat.webp?v=2.1.0`,
        headers: { 'if-none-match': value },
      })
      assert.equal(res.statusCode, 304, `If-None-Match: ${value}`)
      assert.equal(res.body, undefined)
      assert.equal(res.headers.ETag, etag)
      assert.equal(res.headers['Content-Type'], 'image/webp')
      assert.equal(res.headers['Cache-Control'], IMMUTABLE)
      assert.equal('Content-Length' in res.headers, false)
    }
    const cssBytes = readFileSync(path.join(PLUGIN_DIR, 'skin.css'))
    const unversioned = await h.request({
      url: `${ASSET_ROUTE}/skin.css`,
      headers: { 'if-none-match': sha256Etag(cssBytes) },
    })
    assert.equal(unversioned.statusCode, 304)
    assert.equal(unversioned.headers['Cache-Control'], 'no-cache')
  })

  test('a non-matching If-None-Match still returns 200 with the full body', async () => {
    const h = boot()
    const res = await h.request({
      url: `${ASSET_ROUTE}/skin.css`,
      headers: { 'if-none-match': '"deadbeef"' },
    })
    assert.equal(res.statusCode, 200)
    assert.ok(Buffer.isBuffer(res.body))
  })

  test('HEAD with a matching If-None-Match returns 304', async () => {
    const h = boot()
    const bytes = readFileSync(path.join(PLUGIN_DIR, 'skin.css'))
    const res = await h.request({
      method: 'HEAD',
      url: `${ASSET_ROUTE}/skin.css`,
      headers: { 'if-none-match': sha256Etag(bytes) },
    })
    assert.equal(res.statusCode, 304)
    assert.equal(res.body, undefined)
  })

  test('non-GET/HEAD methods return 405 JSON with Allow: GET, HEAD', async () => {
    const h = boot()
    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
      const res = await h.request({ method, url: `${ASSET_ROUTE}/skin.css`, body: 'x' })
      assert.equal(res.statusCode, 405, method)
      assert.equal(res.headers.Allow, 'GET, HEAD', method)
      assert.equal(res.headers['Content-Type'], 'application/json; charset=utf-8')
      assert.deepEqual(h.json(res), { error: '不支持的请求方法' })
    }
  })

  test('unknown or non-whitelisted files return an empty 404', async () => {
    const h = boot()
    const urls = [
      `${ASSET_ROUTE}/does-not-exist.css`,
      `${ASSET_ROUTE}/package.json`, // exists on disk but is not whitelisted
      `${ASSET_ROUTE}/assets/silver-wolf-chat.png`, // legacy png still on disk, no longer whitelisted
      `${ASSET_ROUTE}/skin.json`,
      `${ASSET_ROUTE}/lib/index.js`,
      `${ASSET_ROUTE}/assets/original/silver-wolf-scene-original.png`, // exists, intentionally private
      `${ASSET_ROUTE}/`,
      ASSET_ROUTE, // no trailing slash
    ]
    for (const url of urls) {
      const res = await h.request({ url })
      assert.equal(res.statusCode, 404, url)
      assert.equal(res.body, undefined, url)
    }
  })

  test('path traversal attempts never escape the whitelist (404)', async () => {
    const h = boot()
    const urls = [
      `${ASSET_ROUTE}/../package.json`,
      `${ASSET_ROUTE}/%2e%2e/package.json`,
      `${ASSET_ROUTE}/%2e%2e%2fpackage.json`,
      `${ASSET_ROUTE}/..%5cpackage.json`,
      `${ASSET_ROUTE}/assets/../../package.json`,
      `${ASSET_ROUTE}/%2e%2e/%2e%2e/package.json`,
    ]
    for (const url of urls) {
      const res = await h.request({ url })
      assert.equal(res.statusCode, 404, url)
      assert.equal(res.body, undefined, url)
    }
  })

  test('malformed percent-encoding returns an empty 400', async () => {
    const h = boot()
    for (const url of [`${ASSET_ROUTE}/%E0%A4%A`, `${ASSET_ROUTE}/%`, `${ASSET_ROUTE}/skin%ZZ.css`]) {
      const res = await h.request({ url })
      assert.equal(res.statusCode, 400, url)
      assert.equal(res.body, undefined, url)
    }
  })

  test('asset route has no peer or Origin check (cross-origin GET with null peer is served)', async () => {
    const h = boot()
    const res = await h.request({ url: `${ASSET_ROUTE}/skin.css`, origin: 'http://evil.example', peer: null })
    assert.equal(res.statusCode, 200)
  })
})

// ---------------------------------------------------------------------------
// Manager route: peer + origin gate
// ---------------------------------------------------------------------------
describe('manager route: peer and origin gate', () => {
  test('non-owner peers get 403 on every manager endpoint, before origin or route checks', async () => {
    const h = boot()
    const badPeers = [null, 'owner', {}, { principal: {} }, { principal: { kind: 'guest' } }, { principal: { kind: 'admin' } }]
    for (const peer of badPeers) {
      const label = JSON.stringify(peer)
      for (const res of [
        await get(h, 'list', { peer }),
        await get(h, 'preview?package=dsh-skin-alpha', { peer }),
        await post(h, 'activate', { active: 'alpha' }, { peer }),
        await post(h, 'import', { path: fixture.imports.valid }, { peer }),
        await post(h, 'uninstall', { id: 'beta' }, { peer }),
        await get(h, 'nope', { peer }),
        await h.request({ method: 'GET', url: MANAGER_ROUTE, peer }),
        await get(h, 'list', { peer, origin: 'http://evil.example' }),
      ]) {
        assert.equal(res.statusCode, 403, label)
        assert.deepEqual(h.json(res), { error: '仅限本机所有者访问' }, label)
      }
    }
    assert.deepEqual(h.mutations(), [])
  })

  test('same-origin and missing Origin are accepted for the owner', async () => {
    const h = boot()
    assert.equal((await get(h, 'list', { origin: SAME_ORIGIN })).statusCode, 200)
    assert.equal((await get(h, 'preview?package=dsh-skin-alpha', { origin: SAME_ORIGIN })).statusCode, 200)
    assert.equal((await get(h, 'list')).statusCode, 200)
  })

  test('cross-origin requests to known endpoints are 403 with no manager calls', async () => {
    const h = boot()
    for (const res of [
      await get(h, 'list', { origin: 'http://evil.example' }),
      await get(h, 'preview?package=dsh-skin-alpha', { origin: 'http://evil.example' }),
      await post(h, 'activate', { active: 'alpha' }, { origin: 'http://evil.example' }),
      await post(h, 'uninstall', { id: 'beta' }, { origin: 'http://evil.example' }),
    ]) {
      assert.equal(res.statusCode, 403)
      assert.deepEqual(h.json(res), { error: '只允许本机同源请求' })
    }
    assert.deepEqual(h.mutations(), [])
  })

  test('Origin edge cases: null / port mismatch / host mismatch / malformed / empty / https on http are 403', async () => {
    const h = boot()
    for (const origin of [
      'null',
      'http://127.0.0.1:51044',
      'http://localhost:51043',
      'not a url',
      '',
      `https://${HOST}`, // protocol mismatch on a plain-http socket
      `wss://${HOST}`,
    ]) {
      const res = await get(h, 'list', { origin })
      assert.equal(res.statusCode, 403, `Origin: ${JSON.stringify(origin)}`)
      assert.deepEqual(h.json(res), { error: '只允许本机同源请求' }, `Origin: ${JSON.stringify(origin)}`)
    }
  })

  test('protocol is compared against the socket: https Origin passes only on an encrypted socket', async () => {
    const h = boot()
    assert.equal((await get(h, 'list', { origin: `https://${HOST}`, encrypted: true })).statusCode, 200)
    const wrong = await get(h, 'list', { origin: `http://${HOST}`, encrypted: true })
    assert.equal(wrong.statusCode, 403)
    assert.deepEqual(h.json(wrong), { error: '只允许本机同源请求' })
  })

  test('a request without a Host header is rejected when Origin is present', async () => {
    const h = boot()
    const res = await get(h, 'list', { origin: SAME_ORIGIN, headers: { host: '' } })
    assert.equal(res.statusCode, 403)
    assert.deepEqual(h.json(res), { error: '只允许本机同源请求' })
  })

  test('SNAPSHOT: route/method checks run before the Origin check on unknown paths', async () => {
    const h = boot()
    const unknown = await get(h, 'nope', { origin: 'http://evil.example' })
    assert.equal(unknown.statusCode, 404)
    const wrongMethod = await post(h, 'list', {}, { origin: 'http://evil.example' })
    assert.equal(wrongMethod.statusCode, 405)
    assert.equal(wrongMethod.headers.Allow, 'GET, HEAD')
  })
})

// ---------------------------------------------------------------------------
// Manager route: list & active computation
// ---------------------------------------------------------------------------
describe('manager route: list and active', () => {
  test('GET list returns {managerPackage, managerAvailable, active, skins} with the new per-skin fields', async () => {
    const h = boot()
    const res = await get(h, 'list')
    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['Content-Type'], 'application/json; charset=utf-8')
    assert.equal(res.headers['Cache-Control'], 'no-store')
    assert.equal(res.headers['X-Content-Type-Options'], 'nosniff')
    assert.equal(res.headers['Content-Length'], Buffer.byteLength(res.body))

    const data = h.json(res)
    assert.deepEqual(Object.keys(data).sort(), ['active', 'managerAvailable', 'managerPackage', 'skins'])
    assert.equal(data.managerPackage, MANAGER_PACKAGE)
    assert.equal(data.managerAvailable, true)
    // base bundles: nonremovable is the only enabled non-manager skin → active is derived from bundles.
    assert.equal(data.active, 'nonremovable')
    assert.equal(data.skins.length, 20)

    const keys = ['description', 'enabled', 'error', 'id', 'idConflict', 'manage', 'manager', 'name', 'nameEn', 'order', 'package', 'preview', 'removable', 'version']
    for (const skin of data.skins) {
      assert.deepEqual(Object.keys(skin).sort(), [...keys].sort(), skin.package)
      assert.equal('previewPath' in skin, false, skin.package)
    }

    const ids = data.skins.map((s) => s.id)
    assert.equal(ids[0], MANAGER_ID)
    assert.deepEqual(ids.slice(1, 7), ['beta', 'alpha', 'dup', 'dup', 'incompat', 'notbundle'])
    const tail = data.skins.slice(7)
    assert.ok(tail.every((s) => s.order === 999))
    const tailNames = tail.map((s) => s.name)
    assert.deepEqual(tailNames, [...tailNames].sort((a, b) => a.localeCompare(b, 'zh-CN')))
    assert.deepEqual(
      [...tailNames].sort(),
      ['BigPrev', 'Escape Skin', 'FallbackPrev', 'LightOnly', 'MaxPrev', 'MissingPrev', 'NoBundle', 'NoId', 'NoOrder', 'NonRemovable', 'PickPrev', 'StringPrev', 'WeirdPrev'],
    )

    // Skipped packages never show up.
    for (const hidden of ['hidden', 'dsh-skin-noskin', 'dsh-skin-badjson', 'dsh-skin-arrayskin']) {
      assert.equal(ids.includes(hidden), false, hidden)
    }

    const byPackage = new Map(data.skins.map((s) => [s.package, s]))
    assert.deepEqual(byPackage.get(MANAGER_PACKAGE), {
      id: MANAGER_ID,
      name: '银狼·像素骇入',
      nameEn: 'Silver Wolf // Pixel Intrusion',
      description: 'manager fixture',
      version: '2.1.0',
      package: MANAGER_PACKAGE,
      preview: `${MANAGER_ROUTE}/preview?package=${encodeURIComponent(MANAGER_PACKAGE)}`,
      manage: true,
      enabled: true,
      removable: true,
      manager: true,
      order: 20,
      error: null,
      idConflict: false,
    })
    assert.deepEqual(byPackage.get('dsh-skin-alpha'), {
      id: 'alpha',
      name: 'Alpha Skin',
      nameEn: '',
      description: 'Alpha tagline', // tagline wins over pkg.description
      version: '1.2.3',
      package: 'dsh-skin-alpha',
      preview: `${MANAGER_ROUTE}/preview?package=dsh-skin-alpha`,
      manage: true,
      enabled: false,
      removable: true,
      manager: false,
      order: 10,
      error: null,
      idConflict: false,
    })
    assert.deepEqual(byPackage.get('@acme/dsh-skin-beta'), {
      id: 'beta',
      name: 'Beta Skin',
      nameEn: '',
      description: '',
      version: '0.1.0',
      package: '@acme/dsh-skin-beta',
      preview: null,
      manage: true,
      enabled: false,
      removable: true,
      manager: false,
      order: 5,
      error: null,
      idConflict: false,
    })
    // duplicate ids: both flagged, both still managed
    for (const name of ['dsh-skin-dup-a', 'dsh-skin-dup-b']) {
      const skin = byPackage.get(name)
      assert.equal(skin.id, 'dup')
      assert.equal(skin.idConflict, true)
      assert.equal(skin.manage, true)
      assert.equal(skin.enabled, false)
    }
    // bundle error codes surface; not-bundle is not manageable
    const incompat = byPackage.get('dsh-skin-incompat')
    assert.equal(incompat.error, 'incompatible-version')
    assert.equal(incompat.manage, true)
    const notbundle = byPackage.get('dsh-skin-notbundle')
    assert.equal(notbundle.error, 'not-bundle')
    assert.equal(notbundle.manage, false)
    // preview that escapes the package or uses an unsupported extension is dropped
    assert.equal(byPackage.get('dsh-skin-escape').preview, null)
    assert.equal(byPackage.get('dsh-skin-weirdprev').preview, null)
    assert.equal(byPackage.get('dsh-skin-pickprev').preview, `${MANAGER_ROUTE}/preview?package=dsh-skin-pickprev`)
    // skin.json without id falls back to the package name
    assert.equal(byPackage.get('dsh-skin-noid').id, 'dsh-skin-noid')
    assert.equal(byPackage.get('dsh-skin-noid').name, 'NoId')
    // non-removable bundle flag is surfaced; unmanaged skins are not removable
    assert.equal(byPackage.get('dsh-skin-nonremovable').removable, false)
    assert.equal(byPackage.get('dsh-skin-nonremovable').manage, true)
    assert.equal(byPackage.get('dsh-skin-nonremovable').enabled, true)
    assert.equal(byPackage.get('dsh-skin-nobundle').manage, false)
    assert.equal(byPackage.get('dsh-skin-nobundle').removable, false)
    assert.equal(byPackage.get('dsh-skin-nobundle').error, null)
  })

  test('GET list ignores query strings and calls listBundles()', async () => {
    const h = boot()
    const res = await h.request({ url: `${MANAGER_ROUTE}/list?x=1` })
    assert.equal(res.statusCode, 200)
    assert.ok(h.log.calls.some(([method]) => method === 'listBundles'))
  })

  test('listBundles() throwing yields 503 {error} (no longer a degraded 200)', async (t) => {
    const { h } = fresh(t, { pluginManager: { listBundles: async () => { throw new Error('bundle boom') } } })
    const res = await get(h, 'list')
    assert.equal(res.statusCode, 503)
    assert.deepEqual(h.json(res), { error: '插件管理器暂不可用，请稍后重试' })
    const preview = await get(h, 'preview?package=dsh-skin-alpha')
    assert.equal(preview.statusCode, 200) // preview no longer scans bundles
  })

  test('listBundles() returning a non-array is treated as an empty bundle list', async (t) => {
    const { h } = fresh(t, { pluginManager: { listBundles: async () => null } })
    const res = await get(h, 'list')
    assert.equal(res.statusCode, 200)
    const data = h.json(res)
    assert.equal(data.active, MANAGER_ID)
    for (const skin of data.skins) {
      assert.equal(skin.manage, false, skin.package)
      assert.equal(skin.enabled, false, skin.package)
      assert.equal(skin.removable, false, skin.package)
      assert.equal(skin.error, null, skin.package)
    }
  })

  test('active: no enabled non-manager skin and no stored state → manager skin id', async (t) => {
    const { h } = fresh(t, { bundles: managerOnlyBundles() })
    assert.equal(h.json(await get(h, 'list')).active, MANAGER_ID)
  })

  test('active: stored "official" or a stale id → official; stored manager id → manager id', async (t) => {
    const official = fresh(t, { bundles: managerOnlyBundles() })
    official.profile.writeState('official')
    assert.equal(official.h.json(await get(official.h, 'list')).active, OFFICIAL_ID)

    const stale = fresh(t, { bundles: managerOnlyBundles() })
    stale.profile.writeState('ghost-skin')
    assert.equal(stale.h.json(await get(stale.h, 'list')).active, OFFICIAL_ID)

    const self = fresh(t, { bundles: managerOnlyBundles() })
    self.profile.writeState(MANAGER_ID)
    assert.equal(self.h.json(await get(self.h, 'list')).active, MANAGER_ID)
  })

  test('active: exactly one enabled non-manager skin wins over the stored value', async (t) => {
    const { h, profile } = fresh(t, { bundles: bundlesWithEnabled('dsh-skin-alpha') })
    profile.writeState('official')
    assert.equal(h.json(await get(h, 'list')).active, 'alpha')
  })

  test('active: multiple enabled skins prefer the stored id, otherwise the first in sorted order', async (t) => {
    const preferred = fresh(t, { bundles: bundlesWithEnabled('dsh-skin-alpha', 'dsh-skin-dup-a') })
    preferred.profile.writeState('dup')
    assert.equal(preferred.h.json(await get(preferred.h, 'list')).active, 'dup')

    const fallback = fresh(t, { bundles: bundlesWithEnabled('dsh-skin-alpha', 'dsh-skin-dup-a') })
    fallback.profile.writeState('beta') // not enabled → no match
    assert.equal(fallback.h.json(await get(fallback.h, 'list')).active, 'alpha')
  })

  test('active: self id follows the manager package skin.json id, falling back to silver-wolf when absent', async (t) => {
    const renamed = createBlankProfile()
    t.after(() => renamed.cleanup())
    renamed.addPackage(MANAGER_PACKAGE, {
      pkg: { name: MANAGER_PACKAGE, version: '2.1.0' },
      skin: { id: 'wolf-self', name: 'Wolf Self', order: 20 },
    })
    const h1 = createHarness({ profileDir: renamed.root, bundles: managerOnlyBundles() })
    apply(h1.ctx)
    assert.equal(h1.json(await get(h1, 'list')).active, 'wolf-self')

    const managerless = createBlankProfile()
    t.after(() => managerless.cleanup())
    managerless.addPackage('dsh-skin-alpha', {
      pkg: { name: 'dsh-skin-alpha', version: '1.2.3' },
      skin: { id: 'alpha', name: 'Alpha Skin', order: 10 },
    })
    const h2 = createHarness({ profileDir: managerless.root, bundles: managerOnlyBundles() })
    apply(h2.ctx)
    const data = h2.json(await get(h2, 'list'))
    assert.equal(data.managerAvailable, true)
    assert.deepEqual(data.skins.map((s) => s.id), ['alpha'])
    assert.equal(data.active, MANAGER_ID)
  })
})

// ---------------------------------------------------------------------------
// Manager route: preview
// ---------------------------------------------------------------------------
describe('manager route: preview', () => {
  test('GET preview returns declared bytes with private cache policy, ETag and no CSP for raster images', async () => {
    const h = boot()
    const res = await get(h, 'preview?package=dsh-skin-alpha')
    const expected = fixtureBytes('dsh-skin-alpha', 'preview', 'a.png')
    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['Content-Type'], 'image/png')
    assert.equal(res.headers['Cache-Control'], 'private, max-age=60')
    assert.equal(res.headers['X-Content-Type-Options'], 'nosniff')
    assert.equal(res.headers.ETag, sha256Etag(expected))
    assert.equal(res.headers['Content-Length'], expected.length)
    assert.equal('Content-Security-Policy' in res.headers, false)
    assert.ok(Buffer.isBuffer(res.body))
    assert.ok(res.body.equals(expected))
  })

  test('preview HEAD returns 200 with headers and Content-Length but no body', async () => {
    const h = boot()
    const expected = fixtureBytes('dsh-skin-alpha', 'preview', 'a.png')
    const res = await h.request({ method: 'HEAD', url: `${MANAGER_ROUTE}/preview?package=dsh-skin-alpha` })
    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['Content-Type'], 'image/png')
    assert.equal(res.headers['Content-Length'], expected.length)
    assert.equal(res.headers.ETag, sha256Etag(expected))
    assert.equal(res.body, undefined)
  })

  test('preview If-None-Match returns 304 (exact, weak, list, wildcard)', async () => {
    const h = boot()
    const expected = fixtureBytes('dsh-skin-alpha', 'preview', 'a.png')
    const etag = sha256Etag(expected)
    for (const value of [etag, `W/${etag}`, `"x", ${etag}`, '*']) {
      const res = await get(h, 'preview?package=dsh-skin-alpha', { headers: { 'if-none-match': value } })
      assert.equal(res.statusCode, 304, value)
      assert.equal(res.body, undefined)
      assert.equal(res.headers.ETag, etag)
      assert.equal(res.headers['Cache-Control'], 'private, max-age=60')
    }
    const miss = await get(h, 'preview?package=dsh-skin-alpha', { headers: { 'if-none-match': '"nope"' } })
    assert.equal(miss.statusCode, 200)
  })

  test('preview selection prefers dark, skips unsupported extensions, and accepts a plain string', async () => {
    const h = boot()
    const pick = await get(h, 'preview?package=dsh-skin-pickprev')
    assert.equal(pick.statusCode, 200)
    assert.ok(pick.body.equals(fixtureBytes('dsh-skin-pickprev', 'preview', 'dark.png')))

    const fallback = await get(h, 'preview?package=dsh-skin-fallbackprev')
    assert.equal(fallback.statusCode, 200)
    assert.equal(fallback.headers['Content-Type'], 'image/png')
    assert.ok(fallback.body.equals(fixtureBytes('dsh-skin-fallbackprev', 'preview', 'light.png')))

    const lightOnly = await get(h, 'preview?package=dsh-skin-lightonly')
    assert.equal(lightOnly.statusCode, 200)
    assert.equal(lightOnly.headers['Content-Type'], 'image/webp')
    assert.ok(lightOnly.body.equals(fixtureBytes('dsh-skin-lightonly', 'preview', 'light.webp')))

    const svg = await get(h, 'preview?package=dsh-skin-stringprev')
    assert.equal(svg.statusCode, 200)
    assert.equal(svg.headers['Content-Type'], 'image/svg+xml')
    assert.equal(svg.headers['Content-Security-Policy'], "default-src 'none'; sandbox")
    assert.ok(svg.body.equals(fixtureBytes('dsh-skin-stringprev', 'preview', 'str.svg')))
  })

  test('preview size limit: exactly 8 MiB is served, 8 MiB + 1 byte is 413', async () => {
    const h = boot()
    const max = await get(h, 'preview?package=dsh-skin-maxprev')
    assert.equal(max.statusCode, 200)
    assert.equal(max.headers['Content-Length'], 8 * 1024 * 1024)

    const big = await get(h, 'preview?package=dsh-skin-bigprev')
    assert.equal(big.statusCode, 413)
    assert.deepEqual(h.json(big), { error: '预览图过大' })
  })

  test('preview error paths: 400 missing package, 404 unknown/no-preview/escape/missing-file/bad names', async () => {
    const h = boot()
    const cases = [
      ['preview', 400, '缺少 package'],
      ['preview?package=', 400, '缺少 package'],
      ['preview?package=dsh-skin-unknown', 404, '找不到这个皮肤预览'],
      ['preview?package=favicon', 404, '找不到这个皮肤预览'],
      ['preview?package=dsh-skin-beta', 404, '找不到这个皮肤预览'], // no preview declared
      ['preview?package=dsh-skin-weirdprev', 404, '找不到这个皮肤预览'], // only an unsupported extension → skipped
      ['preview?package=dsh-skin-escape', 404, '找不到这个皮肤预览'], // preview escapes package root
      ['preview?package=dsh-skin-missingprev', 404, '预览图读取失败'], // declared file absent
      ['preview?package=..%2F..%2Fsecret', 404, '找不到这个皮肤预览'],
      ['preview?package=foo%2Fbar%2Fbaz', 404, '找不到这个皮肤预览'],
      ['preview?package=%40scope', 404, '找不到这个皮肤预览'],
      [`preview?package=${'x'.repeat(215)}`, 404, '找不到这个皮肤预览'],
    ]
    for (const [route, status, error] of cases) {
      const res = await get(h, route)
      assert.equal(res.statusCode, status, route)
      assert.deepEqual(h.json(res), { error }, route)
    }
  })

  test('preview: a symlinked preview directory escaping the package is rejected with 404', async (t) => {
    const profile = createBlankProfile()
    t.after(() => profile.cleanup())
    const outside = path.join(profile.root, 'outside')
    mkdirSync(outside, { recursive: true })
    writeFileSync(path.join(outside, 'dark.png'), pngBytes('outside'))
    const pkgDir = profile.addPackage('dsh-skin-linkprev', {
      pkg: { name: 'dsh-skin-linkprev', version: '1.0.0' },
      skin: { id: 'linkprev', name: 'LinkPrev', preview: { dark: 'preview/dark.png' } },
    })
    try {
      symlinkSync(outside, path.join(pkgDir, 'preview'), 'junction')
    } catch (error) {
      t.skip(`cannot create junction here: ${error.code}`)
      return
    }
    const h = createHarness({ profileDir: profile.root })
    apply(h.ctx)
    const res = await get(h, 'preview?package=dsh-skin-linkprev')
    assert.equal(res.statusCode, 404)
    assert.deepEqual(h.json(res), { error: '预览图读取失败' })
  })
})

// ---------------------------------------------------------------------------
// Manager route: activate
// ---------------------------------------------------------------------------
describe('manager route: activate', () => {
  test('activate alpha enables the target first, disables other managed skins, persists state and returns persisted:true', async (t) => {
    const { h, profile } = fresh(t)
    const res = await post(h, 'activate', { active: 'alpha' })
    assert.equal(res.statusCode, 200)
    assert.deepEqual(h.json(res), {
      active: 'alpha',
      changed: [
        { package: 'dsh-skin-alpha', enabled: true },
        { package: 'dsh-skin-nonremovable', enabled: false },
      ],
      restartRequired: false,
      restartReason: null,
      persisted: true,
    })
    assert.deepEqual(h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-alpha', true],
      ['setBundleEnabled', 'dsh-skin-nonremovable', false],
    ])
    const state = profile.readState()
    assert.equal(state.version, 1)
    assert.equal(state.active, 'alpha')
    assert.equal(Number.isNaN(Date.parse(state.updatedAt)), false)
  })

  test('activate by package only (no active) resolves the skin and reports its id', async (t) => {
    const { h } = fresh(t)
    const res = await post(h, 'activate', { package: 'dsh-skin-alpha' })
    assert.equal(res.statusCode, 200)
    assert.equal(h.json(res).active, 'alpha')
    assert.deepEqual(h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-alpha', true],
      ['setBundleEnabled', 'dsh-skin-nonremovable', false],
    ])
  })

  test('activate official disables every managed non-manager skin and persists official', async (t) => {
    const { h, profile } = fresh(t, { bundles: bundlesWithEnabled('dsh-skin-alpha') })
    const res = await post(h, 'activate', { active: 'official' })
    assert.equal(res.statusCode, 200)
    assert.deepEqual(h.json(res), {
      active: 'official',
      changed: [
        { package: 'dsh-skin-alpha', enabled: false },
        { package: 'dsh-skin-nonremovable', enabled: false },
      ],
      restartRequired: false,
      restartReason: null,
      persisted: true,
    })
    assert.deepEqual(h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-alpha', false],
      ['setBundleEnabled', 'dsh-skin-nonremovable', false],
    ])
    assert.equal(profile.readState().active, 'official')
  })

  test('activate silver-wolf (by id or by manager package) keeps the manager enabled and persists silver-wolf', async (t) => {
    for (const body of [{ active: MANAGER_ID }, { package: MANAGER_PACKAGE }]) {
      const { h, profile } = fresh(t, { bundles: bundlesWithEnabled('dsh-skin-alpha') })
      const res = await post(h, 'activate', body)
      assert.equal(res.statusCode, 200, JSON.stringify(body))
      assert.equal(h.json(res).active, MANAGER_ID, JSON.stringify(body))
      assert.deepEqual(h.mutations(), [
        ['setBundleEnabled', 'dsh-skin-alpha', false],
        ['setBundleEnabled', 'dsh-skin-nonremovable', false],
      ])
      assert.equal(profile.readState().active, MANAGER_ID)
    }
  })

  test('package takes precedence over active: {active:"official", package:alpha} activates alpha', async (t) => {
    const { h } = fresh(t)
    const res = await post(h, 'activate', { active: 'official', package: 'dsh-skin-alpha' })
    assert.equal(res.statusCode, 200)
    assert.equal(h.json(res).active, 'alpha')
    assert.deepEqual(h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-alpha', true],
      ['setBundleEnabled', 'dsh-skin-nonremovable', false],
    ])
  })

  test('duplicate id: {active:"dup"} → 409; package selector resolves the exact duplicate', async (t) => {
    const conflict = fresh(t)
    const res = await post(conflict.h, 'activate', { active: 'dup' })
    assert.equal(res.statusCode, 409)
    assert.deepEqual(conflict.h.json(res), { error: '多个皮肤使用了同一个 id，请改用皮肤包名切换' })
    assert.deepEqual(conflict.h.mutations(), [])

    const byPackage = fresh(t)
    const ok = await post(byPackage.h, 'activate', { active: 'dup', package: 'dsh-skin-dup-b' })
    assert.equal(ok.statusCode, 200)
    assert.equal(byPackage.h.json(ok).active, 'dup')
    assert.deepEqual(byPackage.h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-dup-b', true],
      ['setBundleEnabled', 'dsh-skin-nonremovable', false],
    ])
    assert.equal(byPackage.profile.readState().active, 'dup')

    const byA = fresh(t)
    const okA = await post(byA.h, 'activate', { package: 'dsh-skin-dup-a' })
    assert.equal(okA.statusCode, 200)
    assert.deepEqual(byA.h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-dup-a', true],
      ['setBundleEnabled', 'dsh-skin-nonremovable', false],
    ])
  })

  test('activate is idempotent when the target is already enabled and nothing else is on', async (t) => {
    const { h, profile } = fresh(t, { bundles: bundlesWithOnly(MANAGER_PACKAGE, 'dsh-skin-alpha') })
    profile.writeState('alpha')
    const res = await post(h, 'activate', { active: 'alpha' })
    assert.equal(res.statusCode, 200)
    assert.deepEqual(h.json(res), { active: 'alpha', changed: [], restartRequired: false, restartReason: null, persisted: true })
    assert.deepEqual(h.mutations(), [])
  })

  test('unknown id/package → 404; non-managed targets → 400; missing selectors → 400 (no manager calls)', async (t) => {
    const cases = [
      [{ active: 'ghost' }, 404, '找不到这个皮肤'],
      [{ package: 'dsh-skin-ghost' }, 404, '找不到这个皮肤'],
      [{ package: 'dsh-skin-nonexistent', active: 'official' }, 404, '找不到这个皮肤'], // package selector wins even over official
      [{ active: 'nobundle' }, 400, '这个皮肤不是可切换的 DSH 组合包'],
      [{ active: 'notbundle' }, 400, '这个皮肤不是可切换的 DSH 组合包'], // bundle error not-bundle → manage:false
      [{ active: 'escape' }, 400, '这个皮肤不是可切换的 DSH 组合包'],
      [{ package: 'dsh-skin-notbundle' }, 400, '这个皮肤不是可切换的 DSH 组合包'],
      [{}, 400, '缺少要切换的皮肤'],
      [{ active: '' }, 400, '缺少要切换的皮肤'],
      [{ package: '' }, 400, '缺少要切换的皮肤'],
      [{ active: 123 }, 400, '缺少要切换的皮肤'],
      [{ package: 123 }, 400, '缺少要切换的皮肤'],
    ]
    for (const [body, status, error] of cases) {
      const { h, profile } = fresh(t)
      const res = await post(h, 'activate', body)
      assert.equal(res.statusCode, status, JSON.stringify(body))
      assert.deepEqual(h.json(res), { error }, JSON.stringify(body))
      assert.deepEqual(h.mutations(), [], JSON.stringify(body))
      assert.throws(() => profile.readState(), JSON.stringify(body)) // no state file written
    }
  })

  test('result validation: applied / restart-required / overridden / Remote-wrapped / empty object succeed; invalid shapes map to 409/502', async (t) => {
    const cases = [
      [{ application: 'applied' }, 200],
      [{ application: 'restart-required', restartReason: 'no-hmr' }, 200, { restartRequired: true, restartReason: 'no-hmr' }],
      [{ application: 'overridden' }, 200, { restartRequired: true, restartReason: null }],
      [{ value: { application: 'restart-required', restartReason: 'no-hmr' } }, 200, { restartRequired: true, restartReason: 'no-hmr' }],
      [{}, 200, { restartRequired: false, restartReason: null }], // no application key → treated as success
      [undefined, 502, { error: '皮肤管理操作没有返回结果' }],
      [null, 502, { error: '皮肤管理操作没有返回结果' }],
      [{ application: 'weird' }, 409, { error: '皮肤管理操作失败' }],
      [{ application: 'cancelled' }, 409, { error: '操作已取消' }],
      [{ application: 123 }, 502, { error: '皮肤管理操作返回了未知状态' }],
      [{ value: { application: 'weird' } }, 409, { error: '皮肤管理操作失败' }],
    ]
    for (const [result, status, expected] of cases) {
      const { h } = fresh(t, { pluginManager: { setBundleEnabled: async () => result } })
      const res = await post(h, 'activate', { active: 'alpha' })
      assert.equal(res.statusCode, status, JSON.stringify(result))
      const body = h.json(res)
      if (status === 200) {
        assert.equal(body.active, 'alpha')
        if (expected) {
          assert.equal(body.restartRequired, expected.restartRequired, JSON.stringify(result))
          assert.equal(body.restartReason, expected.restartReason, JSON.stringify(result))
        }
      } else {
        assert.deepEqual(body, expected, JSON.stringify(result))
      }
    }
  })

  test('manager error codes map to 409/500 messages (table)', async (t) => {
    const cases = [
      [{ code: 'stop-profile' }, 409, '请先完全退出 DSH 并重新打开，然后再试一次'],
      [{ code: 'not-bundle' }, 409, '这个包不是可切换的 DSH 组合包'],
      [{ code: 'already-installed' }, 409, '这个皮肤已经安装过了'],
      [{ code: 'not-removable' }, 409, '这个皮肤包不允许卸载'],
      [{ code: 'management-required' }, 409, '这个包由 DSH 管理，不能在皮肤管理器里修改'],
      [{ code: 'bundle-in-use' }, 409, '皮肤正在使用中，请先切换后再操作'],
      [{ code: 'invalid-spec' }, 409, '皮肤包的安装来源无效'],
      [{ code: 'unsupported-platform' }, 409, '这个皮肤不支持当前平台'],
      [{ code: 'incompatible-version' }, 409, '这个皮肤与当前 DSH 版本不兼容'],
      [{ code: 'incompatible-version', incompatible: [{ name: 'a' }, 'b', { name: 'c' }, { name: 'd' }, 42] }, 409, '这个皮肤与当前 DSH 版本不兼容：a、b、c'],
      [{ code: 'weird-code' }, 409, '皮肤管理操作失败：weird-code'],
      [{ code: 'management-required', message: 'ignored' }, 409, '这个包由 DSH 管理，不能在皮肤管理器里修改'],
      [{ code: 'op', message: 'm' }, 409, '皮肤管理操作失败：op'],
      [{ code: 'operation-error', diagnostic: '\u001b[31mboom\u001b[0m detail' }, 500, 'boom detail'],
      [{ code: 'operation-error', diagnostic: 'x'.repeat(700) }, 500, `${'x'.repeat(600)}…`],
      [{ code: 'operation-error' }, 500, '皮肤管理操作失败'],
      [{ message: 'boom from manager' }, 500, '皮肤管理操作失败'],
      [{ message: 'EPERM: C:\\secret\\profile failed' }, 500, '皮肤管理操作失败'],
      [{ message: 'x', code: 'operation-error', diagnostic: 42 }, 500, '皮肤管理操作失败'],
    ]
    for (const [error, status, message] of cases) {
      const { h } = fresh(t, { pluginManager: { setBundleEnabled: async () => ({ error }) } })
      const res = await post(h, 'activate', { active: 'alpha' })
      assert.equal(res.statusCode, status, JSON.stringify(error))
      assert.equal(res.headers['Content-Type'], 'application/json; charset=utf-8')
      assert.deepEqual(h.json(res), { error: message }, JSON.stringify(error))
      assert.equal(h.mutations().length, 1, 'must abort before touching the next bundle')
    }
  })

  test('Remote-wrapped error result is unwrapped', async (t) => {
    const { h } = fresh(t, { pluginManager: { setBundleEnabled: async () => ({ value: { error: { code: 'stop-profile' } } }) } })
    const res = await post(h, 'activate', { active: 'alpha' })
    assert.equal(res.statusCode, 409)
    assert.deepEqual(h.json(res), { error: '请先完全退出 DSH 并重新打开，然后再试一次' })
  })

  test('failure on the second change rolls back the applied first change in reverse order and writes no state', async (t) => {
    const { h, profile } = fresh(t, {
      pluginManager: {
        setBundleEnabled: async (name) => (name === 'dsh-skin-nonremovable' ? { error: { code: 'stop-profile' } } : { application: 'applied' }),
      },
    })
    const res = await post(h, 'activate', { active: 'alpha' })
    assert.equal(res.statusCode, 409)
    assert.deepEqual(h.json(res), { error: '请先完全退出 DSH 并重新打开，然后再试一次' })
    assert.deepEqual(h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-alpha', true],
      ['setBundleEnabled', 'dsh-skin-nonremovable', false],
      ['setBundleEnabled', 'dsh-skin-alpha', false], // rollback to original enabled:false
    ])
    assert.throws(() => profile.readState())
  })

  test('failure on the first change performs no rollback calls', async (t) => {
    const { h } = fresh(t, {
      pluginManager: { setBundleEnabled: async () => ({ error: { code: 'bundle-in-use' } }) },
    })
    const res = await post(h, 'activate', { active: 'alpha' })
    assert.equal(res.statusCode, 409)
    assert.deepEqual(h.json(res), { error: '皮肤正在使用中，请先切换后再操作' })
    assert.deepEqual(h.mutations(), [['setBundleEnabled', 'dsh-skin-alpha', true]])
  })

  test('a throwing rollback is swallowed and the original failure is returned', async (t) => {
    const { h } = fresh(t, {
      pluginManager: {
        setBundleEnabled: async (name, enabled) => {
          if (name === 'dsh-skin-nonremovable') return { error: { code: 'stop-profile' } }
          if (name === 'dsh-skin-alpha' && enabled === false) throw new Error('rollback boom')
          return { application: 'applied' }
        },
      },
    })
    const res = await post(h, 'activate', { active: 'alpha' })
    assert.equal(res.statusCode, 409)
    assert.deepEqual(h.json(res), { error: '请先完全退出 DSH 并重新打开，然后再试一次' })
    assert.deepEqual(h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-alpha', true],
      ['setBundleEnabled', 'dsh-skin-nonremovable', false],
      ['setBundleEnabled', 'dsh-skin-alpha', false],
    ])
  })

  test('persisted:false when the state file cannot be written (state path is a directory)', async (t) => {
    const { h, profile } = fresh(t)
    mkdirSync(profile.stateFile)
    const res = await post(h, 'activate', { active: 'alpha' })
    assert.equal(res.statusCode, 200)
    const body = h.json(res)
    assert.equal(body.persisted, false)
    assert.equal(body.active, 'alpha')
    assert.equal(body.changed.length, 2)
  })

  test('concurrent activate requests are serialized by the manager lock', async (t) => {
    const { h, profile } = fresh(t, {
      pluginManager: {
        setBundleEnabled: async () => {
          await new Promise((resolve) => setTimeout(resolve, 5))
          return { application: 'applied' }
        },
      },
    })
    const [first, second] = await Promise.all([
      post(h, 'activate', { active: 'alpha' }),
      post(h, 'activate', { active: 'beta' }),
    ])
    assert.equal(first.statusCode, 200)
    assert.equal(second.statusCode, 200)
    assert.deepEqual(h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-alpha', true],
      ['setBundleEnabled', 'dsh-skin-nonremovable', false],
      ['setBundleEnabled', '@acme/dsh-skin-beta', true],
      ['setBundleEnabled', 'dsh-skin-alpha', false],
    ])
    assert.equal(profile.readState().active, 'beta')
  })

  test('listBundles() failure during activate → 503 and no state write', async (t) => {
    const { h, profile } = fresh(t, { pluginManager: { listBundles: async () => { throw new Error('down') } } })
    const res = await post(h, 'activate', { active: 'alpha' })
    assert.equal(res.statusCode, 503)
    assert.deepEqual(h.json(res), { error: '插件管理器暂不可用，请稍后重试' })
    assert.throws(() => profile.readState())
  })
})

// ---------------------------------------------------------------------------
// Manager route: import
// ---------------------------------------------------------------------------
describe('manager route: import', () => {
  test('valid absolute directory imports with enabled:false via its realpath and returns package + restart info', async (t) => {
    const { h, profile } = fresh(t)
    const res = await post(h, 'import', { path: profile.imports.valid })
    assert.equal(res.statusCode, 200)
    assert.deepEqual(h.json(res), { package: 'dsh-skin-imported', restartRequired: false, restartReason: null })
    assert.deepEqual(h.mutations(), [['installBundle', realpathSync(profile.imports.valid), { enabled: false }]])
  })

  test('installBundle restart-required / overridden / Remote-wrapped results are surfaced', async (t) => {
    const cases = [
      [{ application: 'restart-required', restartReason: 'no-hmr' }, { restartRequired: true, restartReason: 'no-hmr' }],
      [{ application: 'overridden' }, { restartRequired: true, restartReason: null }],
      [{ value: { application: 'restart-required', restartReason: 'no-hmr' } }, { restartRequired: true, restartReason: 'no-hmr' }],
      [{ application: 'applied' }, { restartRequired: false, restartReason: null }],
    ]
    for (const [result, expected] of cases) {
      const { h, profile } = fresh(t, { pluginManager: { installBundle: async () => result } })
      const res = await post(h, 'import', { path: profile.imports.valid })
      assert.equal(res.statusCode, 200, JSON.stringify(result))
      assert.deepEqual(h.json(res), { package: 'dsh-skin-imported', ...expected }, JSON.stringify(result))
    }
  })

  test('installBundle error results map through the code table (no longer a single 500 message)', async (t) => {
    const cases = [
      [{ error: { code: 'already-installed' } }, 409, '这个皮肤已经安装过了'],
      [{ error: { code: 'stop-profile' } }, 409, '请先完全退出 DSH 并重新打开，然后再试一次'],
      [{ error: { code: 'operation-error', diagnostic: 'pnpm failed: EACCES' } }, 500, 'pnpm failed: EACCES'],
      [{ error: { code: 'operation-error' } }, 500, '皮肤管理操作失败'],
      [{ error: { code: 'weird-code' } }, 409, '皮肤管理操作失败：weird-code'],
      [{ application: 'failed' }, 409, '皮肤管理操作失败'],
      [{ application: 'cancelled' }, 409, '操作已取消'],
      [undefined, 502, '皮肤管理操作没有返回结果'],
      [{ application: 'weird' }, 409, '皮肤管理操作失败'],
    ]
    for (const [result, status, message] of cases) {
      const { h, profile } = fresh(t, { pluginManager: { installBundle: async () => result } })
      const res = await post(h, 'import', { path: profile.imports.valid })
      assert.equal(res.statusCode, status, JSON.stringify(result))
      assert.deepEqual(h.json(res), { error: message }, JSON.stringify(result))
    }
  })

  test('missing / non-string / relative / nonexistent / non-directory paths are rejected with 400 and no manager calls', async (t) => {
    const { h, profile } = fresh(t)
    const filePath = path.join(profile.root, 'outside.yml')
    const cases = [
      [{}, '没有选择目录'],
      [{ path: '' }, '没有选择目录'],
      [{ path: '   ' }, '没有选择目录'],
      [{ path: 42 }, '没有选择目录'],
      [{ path: 'relative/skin' }, '皮肤目录必须是绝对路径'],
      [{ path: './skin' }, '皮肤目录必须是绝对路径'],
      [{ path: '..\\skin' }, '皮肤目录必须是绝对路径'],
      [{ path: path.join(profile.root, 'imports', 'does-not-exist') }, '皮肤目录不存在或无法读取'],
      [{ path: filePath }, '皮肤目录不存在或无法读取'],
    ]
    for (const [body, message] of cases) {
      const res = await post(h, 'import', body)
      assert.equal(res.statusCode, 400, JSON.stringify(body))
      assert.deepEqual(h.json(res), { error: message }, JSON.stringify(body))
    }
    assert.deepEqual(h.mutations(), [])
  })

  test('directory validation messages: package.json, name, skin.json, patch declaration, patch file, manager package', async (t) => {
    const { h, profile } = fresh(t)
    const cases = [
      [profile.imports.nopkg, '这个目录不是 DSH 皮肤包（缺少合法的 package.json）'],
      [profile.imports.badpkg, '这个目录不是 DSH 皮肤包（缺少合法的 package.json）'],
      [profile.imports.badname, 'package.json 的 name 不是合法的包名'],
      [profile.imports.noskin, '这个目录不是 DSH 皮肤包（缺少合法的 skin.json）'],
      [profile.imports.badskin, '这个目录不是 DSH 皮肤包（缺少合法的 skin.json）'],
      [profile.imports.nopatch, '这个包没有声明 dsh.bundle.patch，不能作为皮肤组合包导入'],
      [profile.imports.badpatch, '这个包没有声明 dsh.bundle.patch，不能作为皮肤组合包导入'],
      [profile.imports.ghostpatch, '皮肤包声明的 dsh.bundle.patch 文件不存在'],
      [profile.imports.outsidepatch, '皮肤包声明的 dsh.bundle.patch 文件不存在'],
      [profile.imports.dirpatch, '皮肤包声明的 dsh.bundle.patch 文件不存在'],
      [profile.imports.manager, '不能通过皮肤管理器导入管理器所在的包'],
    ]
    for (const [dir, message] of cases) {
      const res = await post(h, 'import', { path: dir })
      assert.equal(res.statusCode, 400, dir)
      assert.deepEqual(h.json(res), { error: message }, dir)
    }
    assert.deepEqual(h.mutations(), [])
  })

  test('symlinked directory is resolved via realpath before installBundle', async (t) => {
    const { h, profile } = fresh(t)
    const link = path.join(profile.importsRoot, 'valid-link')
    try {
      symlinkSync(profile.imports.valid, link, 'junction')
    } catch (error) {
      t.skip(`cannot create junction here: ${error.code}`)
      return
    }
    const res = await post(h, 'import', { path: link })
    assert.equal(res.statusCode, 200)
    assert.deepEqual(h.mutations(), [['installBundle', realpathSync(profile.imports.valid), { enabled: false }]])
  })
})

// ---------------------------------------------------------------------------
// Manager route: uninstall
// ---------------------------------------------------------------------------
describe('manager route: uninstall', () => {
  test('uninstalling a disabled managed skin calls removeBundle only', async (t) => {
    const { h } = fresh(t)
    const res = await post(h, 'uninstall', { id: 'beta' })
    assert.equal(res.statusCode, 200)
    assert.deepEqual(h.json(res), { package: '@acme/dsh-skin-beta', restartRequired: false, restartReason: null })
    assert.deepEqual(h.mutations(), [['removeBundle', '@acme/dsh-skin-beta']])
  })

  test('package selector works on its own and takes precedence over id', async (t) => {
    const byPackage = fresh(t)
    const res = await post(byPackage.h, 'uninstall', { package: '@acme/dsh-skin-beta' })
    assert.equal(res.statusCode, 200)
    assert.equal(byPackage.h.json(res).package, '@acme/dsh-skin-beta')
    assert.deepEqual(byPackage.h.mutations(), [['removeBundle', '@acme/dsh-skin-beta']])

    const both = fresh(t)
    const res2 = await post(both.h, 'uninstall', { id: 'alpha', package: '@acme/dsh-skin-beta' })
    assert.equal(res2.statusCode, 200)
    assert.deepEqual(both.h.mutations(), [['removeBundle', '@acme/dsh-skin-beta']])
  })

  test('uninstalling an enabled managed skin disables it first, then removes it', async (t) => {
    const { h } = fresh(t, { bundles: bundlesWithEnabled('dsh-skin-alpha') })
    const res = await post(h, 'uninstall', { id: 'alpha' })
    assert.equal(res.statusCode, 200)
    assert.deepEqual(h.json(res), { package: 'dsh-skin-alpha', restartRequired: false, restartReason: null })
    assert.deepEqual(h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-alpha', false],
      ['removeBundle', 'dsh-skin-alpha'],
    ])
  })

  test('duplicate id: {id:"dup"} → 409; package selector removes the exact duplicate', async (t) => {
    const conflict = fresh(t)
    const res = await post(conflict.h, 'uninstall', { id: 'dup' })
    assert.equal(res.statusCode, 409)
    assert.deepEqual(conflict.h.json(res), { error: '多个皮肤使用了同一个 id，请改用皮肤包名卸载' })
    assert.deepEqual(conflict.h.mutations(), [])

    const byPackage = fresh(t)
    const ok = await post(byPackage.h, 'uninstall', { package: 'dsh-skin-dup-b' })
    assert.equal(ok.statusCode, 200)
    assert.equal(byPackage.h.json(ok).package, 'dsh-skin-dup-b')
    assert.deepEqual(byPackage.h.mutations(), [['removeBundle', 'dsh-skin-dup-b']])
  })

  test('protected / unknown / missing targets are rejected with 400/404 and no manager calls', async (t) => {
    const cases = [
      [{ id: MANAGER_ID }, 400, '管理器所在皮肤不能在这里卸载'],
      [{ package: MANAGER_PACKAGE }, 400, '管理器所在皮肤不能在这里卸载'],
      [{ id: 'nobundle' }, 400, '这个皮肤不是可管理的 DSH 组合包'],
      [{ id: 'notbundle' }, 400, '这个皮肤不是可管理的 DSH 组合包'],
      [{ id: 'nonremovable' }, 400, '这个皮肤包不允许卸载'],
      [{}, 400, '缺少要卸载的皮肤'],
      [{ id: '' }, 400, '缺少要卸载的皮肤'],
      [{ id: 7 }, 400, '缺少要卸载的皮肤'],
      [{ package: 7 }, 400, '缺少要卸载的皮肤'],
      [{ id: 'dsh-skin-alpha' }, 404, '找不到这个皮肤'], // lookup is by skin.id, not package name
      [{ id: 'ghost' }, 404, '找不到这个皮肤'],
      [{ package: 'dsh-skin-ghost' }, 404, '找不到这个皮肤'],
    ]
    for (const [body, status, message] of cases) {
      const { h } = fresh(t)
      const res = await post(h, 'uninstall', body)
      assert.equal(res.statusCode, status, JSON.stringify(body))
      assert.deepEqual(h.json(res), { error: message }, JSON.stringify(body))
      assert.deepEqual(h.mutations(), [], JSON.stringify(body))
    }
  })

  test('removeBundle failure re-enables the previously enabled skin and returns the mapped error', async (t) => {
    const { h } = fresh(t, {
      bundles: bundlesWithEnabled('dsh-skin-alpha'),
      pluginManager: { removeBundle: async () => ({ error: { code: 'stop-profile' } }) },
    })
    const res = await post(h, 'uninstall', { id: 'alpha' })
    assert.equal(res.statusCode, 409)
    assert.deepEqual(h.json(res), { error: '请先完全退出 DSH 并重新打开，然后再试一次' })
    assert.deepEqual(h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-alpha', false],
      ['removeBundle', 'dsh-skin-alpha'],
      ['setBundleEnabled', 'dsh-skin-alpha', true],
    ])
  })

  test('disable failure never calls removeBundle and does not attempt a redundant re-enable', async (t) => {
    const { h } = fresh(t, {
      bundles: bundlesWithEnabled('dsh-skin-alpha'),
      pluginManager: { setBundleEnabled: async () => ({ application: 'failed' }) },
    })
    const res = await post(h, 'uninstall', { id: 'alpha' })
    assert.equal(res.statusCode, 409)
    assert.deepEqual(h.json(res), { error: '皮肤管理操作失败' })
    assert.deepEqual(h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-alpha', false],
    ])
  })

  test('a throwing rollback is swallowed and the original failure is returned', async (t) => {
    const { h } = fresh(t, {
      bundles: bundlesWithEnabled('dsh-skin-alpha'),
      pluginManager: {
        removeBundle: async () => ({ error: { code: 'stop-profile' } }),
        setBundleEnabled: async (name, enabled) => {
          if (enabled === false) return { application: 'applied' }
          throw new Error('rollback boom')
        },
      },
    })
    const res = await post(h, 'uninstall', { id: 'alpha' })
    assert.equal(res.statusCode, 409)
    assert.deepEqual(h.json(res), { error: '请先完全退出 DSH 并重新打开，然后再试一次' })
    assert.deepEqual(h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-alpha', false],
      ['removeBundle', 'dsh-skin-alpha'],
      ['setBundleEnabled', 'dsh-skin-alpha', true],
    ])
  })

  test('restart-required from removeBundle is surfaced (including Remote-wrapped results)', async (t) => {
    const direct = fresh(t, {
      pluginManager: { removeBundle: async () => ({ application: 'restart-required', restartReason: 'no-hmr' }) },
    })
    const r1 = await post(direct.h, 'uninstall', { id: 'beta' })
    assert.equal(r1.statusCode, 200)
    assert.equal(direct.h.json(r1).restartRequired, true)
    assert.equal(direct.h.json(r1).restartReason, 'no-hmr')

    const wrapped = fresh(t, {
      pluginManager: { removeBundle: async () => ({ value: { application: 'overridden' } }) },
    })
    const r2 = await post(wrapped.h, 'uninstall', { id: 'beta' })
    assert.equal(r2.statusCode, 200)
    assert.equal(wrapped.h.json(r2).restartRequired, true)
    assert.equal(wrapped.h.json(r2).restartReason, null)
  })

  test('undefined removeBundle result → 502 and rollback for an enabled skin', async (t) => {
    const { h } = fresh(t, {
      bundles: bundlesWithEnabled('dsh-skin-alpha'),
      pluginManager: { removeBundle: async () => undefined },
    })
    const res = await post(h, 'uninstall', { id: 'alpha' })
    assert.equal(res.statusCode, 502)
    assert.deepEqual(h.json(res), { error: '皮肤管理操作没有返回结果' })
    assert.deepEqual(h.mutations(), [
      ['setBundleEnabled', 'dsh-skin-alpha', false],
      ['removeBundle', 'dsh-skin-alpha'],
      ['setBundleEnabled', 'dsh-skin-alpha', true],
    ])
  })

  test('successful uninstall clears a stored active that matches the skin id or package → official', async (t) => {
    for (const stored of ['alpha', 'dsh-skin-alpha']) {
      const { h, profile } = fresh(t, { bundles: bundlesWithEnabled('dsh-skin-alpha') })
      profile.writeState(stored)
      const res = await post(h, 'uninstall', { id: 'alpha' })
      assert.equal(res.statusCode, 200, stored)
      assert.equal(profile.readState().active, OFFICIAL_ID, stored)
    }
  })

  test('successful uninstall leaves a stored active that points at another skin untouched', async (t) => {
    const { h, profile } = fresh(t)
    profile.writeState('alpha')
    const res = await post(h, 'uninstall', { package: '@acme/dsh-skin-beta' })
    assert.equal(res.statusCode, 200)
    assert.equal(profile.readState().active, 'alpha')
  })
})

// ---------------------------------------------------------------------------
// Manager route: body parsing, routing
// ---------------------------------------------------------------------------
describe('manager route: request validation and routing', () => {
  test('empty body / invalid JSON / null / array / string / number / boolean → 400', async () => {
    const h = boot()
    const cases = [
      [undefined, '请求体不能为空'],
      ['', '请求体不能为空'],
      ['{bad', '请求体不是合法 JSON'],
      ['null', '请求体必须是 JSON 对象'],
      ['[]', '请求体必须是 JSON 对象'],
      ['"text"', '请求体必须是 JSON 对象'],
      ['123', '请求体必须是 JSON 对象'],
      ['true', '请求体必须是 JSON 对象'],
    ]
    for (const [body, message] of cases) {
      const res = await post(h, 'activate', body)
      assert.equal(res.statusCode, 400, JSON.stringify(body))
      assert.equal(res.headers['Content-Type'], 'application/json; charset=utf-8')
      assert.deepEqual(h.json(res), { error: message }, JSON.stringify(body))
    }
    assert.deepEqual(h.mutations(), [])
  })

  test('Content-Length above 64 KiB short-circuits to 413 and resumes the request', async () => {
    const h = boot()
    const res = await post(h, 'activate', undefined, {
      headers: { 'content-length': String(MAX_JSON_BYTES + 1) },
    })
    assert.equal(res.statusCode, 413)
    assert.deepEqual(h.json(res), { error: '请求体过大（上限 64 KiB）' })
    assert.equal(res.req.resumed, true)
  })

  test('actual body above 64 KiB (with or without an honest Content-Length) → 413 and resume', async () => {
    const base = JSON.stringify({ active: '', pad: '' })
    const exactPad = MAX_JSON_BYTES - Buffer.byteLength(base)
    const exact = JSON.stringify({ active: '', pad: 'x'.repeat(exactPad) })
    assert.equal(Buffer.byteLength(exact), MAX_JSON_BYTES)
    const over = JSON.stringify({ active: '', pad: 'x'.repeat(exactPad + 1) })
    assert.equal(Buffer.byteLength(over), MAX_JSON_BYTES + 1)

    const h1 = boot()
    const ok = await post(h1, 'activate', exact)
    assert.equal(ok.statusCode, 400) // body accepted, then fails selector validation
    assert.deepEqual(h1.json(ok), { error: '缺少要切换的皮肤' })

    const h2 = boot()
    const tooBig = await post(h2, 'activate', over)
    assert.equal(tooBig.statusCode, 413)
    assert.deepEqual(h2.json(tooBig), { error: '请求体过大（上限 64 KiB）' })
    assert.equal(tooBig.req.resumed, true)

    const h3 = boot()
    const lying = await post(h3, 'activate', over, { headers: { 'content-length': '10' } })
    assert.equal(lying.statusCode, 413)
    assert.deepEqual(h3.json(lying), { error: '请求体过大（上限 64 KiB）' })
  })

  test('request stream error / abort events → 400', async () => {
    const h = boot()
    const errored = await post(h, 'activate', undefined, { fail: 'error' })
    assert.equal(errored.statusCode, 400)
    assert.deepEqual(h.json(errored), { error: '请求体读取失败' })
    const aborted = await post(h, 'activate', undefined, { fail: 'aborted' })
    assert.equal(aborted.statusCode, 400)
    assert.deepEqual(h.json(aborted), { error: '请求被中断' })
  })

  test('SNAPSHOT: Content-Type is not enforced (JSON sent as text/plain is parsed)', async () => {
    const h = boot()
    const res = await post(h, 'activate', JSON.stringify({ active: '' }), { headers: { 'content-type': 'text/plain' } })
    assert.equal(res.statusCode, 400)
    assert.deepEqual(h.json(res), { error: '缺少要切换的皮肤' })
  })

  test('GET/HEAD on POST endpoints → 405 Allow: POST; POST on GET endpoints → 405 Allow: GET, HEAD', async () => {
    const h = boot()
    const cases = [
      [{ method: 'GET', url: `${MANAGER_ROUTE}/activate` }, 'POST'],
      [{ method: 'GET', url: `${MANAGER_ROUTE}/import` }, 'POST'],
      [{ method: 'GET', url: `${MANAGER_ROUTE}/uninstall` }, 'POST'],
      [{ method: 'HEAD', url: `${MANAGER_ROUTE}/activate` }, 'POST'],
      [{ method: 'POST', url: `${MANAGER_ROUTE}/list`, body: '{}' }, 'GET, HEAD'],
      [{ method: 'POST', url: `${MANAGER_ROUTE}/preview?package=dsh-skin-alpha`, body: '{}' }, 'GET, HEAD'],
    ]
    for (const [req, allow] of cases) {
      const res = await h.request(req)
      assert.equal(res.statusCode, 405, `${req.method} ${req.url}`)
      assert.equal(res.headers.Allow, allow, `${req.method} ${req.url}`)
      assert.equal(res.headers['Content-Type'], 'application/json; charset=utf-8')
      assert.deepEqual(h.json(res), { error: '不支持的请求方法' }, `${req.method} ${req.url}`)
    }
    assert.deepEqual(h.mutations(), [])
  })

  test('other methods on any manager path → 405 Allow: GET, HEAD, POST', async () => {
    const h = boot()
    for (const [method, url] of [
      ['PUT', `${MANAGER_ROUTE}/list`],
      ['DELETE', `${MANAGER_ROUTE}/uninstall`],
      ['PATCH', `${MANAGER_ROUTE}/activate`],
      ['OPTIONS', `${MANAGER_ROUTE}/nope`],
    ]) {
      const res = await h.request({ method, url, body: '{}' })
      assert.equal(res.statusCode, 405, `${method} ${url}`)
      assert.equal(res.headers.Allow, 'GET, HEAD, POST', `${method} ${url}`)
      assert.deepEqual(h.json(res), { error: '不支持的请求方法' }, `${method} ${url}`)
    }
  })

  test('unknown endpoints and the bare manager prefix → 404 JSON {error}', async () => {
    const h = boot()
    const cases = [
      { method: 'GET', url: `${MANAGER_ROUTE}/nope` },
      { method: 'HEAD', url: `${MANAGER_ROUTE}/nope` },
      { method: 'POST', url: `${MANAGER_ROUTE}/nope`, body: '{}' },
      { method: 'GET', url: MANAGER_ROUTE },
      { method: 'GET', url: `${MANAGER_ROUTE}/` },
      { method: 'POST', url: MANAGER_ROUTE, body: '{}' },
      { method: 'POST', url: `${MANAGER_ROUTE}/`, body: '{}' },
      { method: 'HEAD', url: `${MANAGER_ROUTE}/` },
      { method: 'DELETE', url: MANAGER_ROUTE },
      { method: 'GET', url: `${MANAGER_ROUTE}/list/` },
      { method: 'POST', url: `${MANAGER_ROUTE}/activate/`, body: '{"active":"alpha"}' },
    ]
    for (const req of cases) {
      const res = await h.request(req)
      assert.equal(res.statusCode, 404, `${req.method} ${req.url}`)
      assert.deepEqual(h.json(res), { error: '未知的皮肤管理接口' }, `${req.method} ${req.url}`)
    }
    assert.deepEqual(h.mutations(), [])
  })

  test('HEAD /list is handled like GET and returns 200 with JSON headers', async () => {
    const h = boot()
    const res = await h.request({ method: 'HEAD', url: `${MANAGER_ROUTE}/list` })
    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['Content-Type'], 'application/json; charset=utf-8')
    assert.equal(res.headers['Cache-Control'], 'no-store')
  })

  test('SNAPSHOT: without profileContext.dir the scan falls back to path.dirname(PACKAGE_ROOT)/node_modules', async () => {
    // v2.1.0 fixed the fallback: when the parent dir is not literally named
    // "node_modules" the plugin appends "/node_modules". In this workspace layout
    // the parent is the workspace folder, so <workspace>/node_modules is probed,
    // does not exist, and packageDirectories() returns [] → empty skin list (200),
    // NOT the manager package itself (that was the v2.0.3 bug B4).
    // Runs in a child with DSH_PROFILE_DIR cleared so the real profile is never scanned.
    const { execFileSync } = await import('node:child_process')
    const entryHref = pathToFileURL(path.join(PLUGIN_DIR, 'lib', 'index.js')).href
    const helpersHref = pathToFileURL(path.join(TESTS_DIR, 'helpers.mjs')).href
    const script = [
      `import { apply } from ${JSON.stringify(entryHref)}`,
      `import { createHarness } from ${JSON.stringify(helpersHref)}`,
      'const h = createHarness({ profileContext: null })',
      'apply(h.ctx)',
      "const res = await h.request({ url: '/api/skin-manager/list' })",
      'process.stdout.write(JSON.stringify({ statusCode: res.statusCode, body: res.body }))',
    ].join('\n')
    const stdout = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: WORKSPACE_DIR,
      env: { ...process.env, DSH_PROFILE_DIR: '' },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const { statusCode, body } = JSON.parse(stdout)
    assert.equal(statusCode, 200)
    const data = JSON.parse(body)
    assert.equal(data.managerPackage, MANAGER_PACKAGE)
    assert.equal(data.managerAvailable, true)
    assert.deepEqual(data.skins, [])
    assert.equal(data.active, MANAGER_ID)
  })

  test('state file name and location are <profileDir>/silver-wolf-manager-state.json', () => {
    assert.equal(STATE_FILE_NAME, 'silver-wolf-manager-state.json')
    assert.equal(path.dirname(fixture.nodeModules), fixture.root)
    assert.ok(existsSync(path.join(PLUGIN_DIR, 'package.json')))
    assert.equal(baseBundles().length, 8)
  })
})
