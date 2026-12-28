// Shared fixtures for the dsh-skin-silver-wolf-topic v2.1.0 test baseline.
// No external dependencies: plain Node ESM, node:test and node:fs only.
import { EventEmitter } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const TESTS_DIR = path.dirname(fileURLToPath(import.meta.url))
export const WORKSPACE_DIR = path.resolve(TESTS_DIR, '..')
// Tests live both in the authoring workspace (tests/ next to the package
// directory) and in the repository root (tests/ inside the package). Resolve
// whichever layout is present.
const nestedPluginDir = path.join(WORKSPACE_DIR, 'dsh-skin-silver-wolf-topic')
export const PLUGIN_DIR = existsSync(path.join(nestedPluginDir, 'package.json'))
  ? nestedPluginDir
  : WORKSPACE_DIR

export const MANAGER_PACKAGE = 'dsh-skin-silver-wolf-topic'
export const MANAGER_ID = 'silver-wolf'
export const OFFICIAL_ID = 'official'
export const ASSET_ROUTE = '/skin-assets/silver-wolf'
export const MANAGER_ROUTE = '/api/skin-manager'
export const HOST = '127.0.0.1:51043'
export const SAME_ORIGIN = `http://${HOST}`
export const STATE_FILE_NAME = 'silver-wolf-manager-state.json'
export const MAX_JSON_BYTES = 64 * 1024
export const MAX_PREVIEW_BYTES = 8 * 1024 * 1024
export const OWNER_PEER = { principal: { kind: 'owner' } }

// Small but real PNG signature + distinct payload bytes so each fixture file differs.
export function pngBytes(label) {
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.from(`fixture:${label}`, 'utf8'),
  ])
}

function writeFile(file, data) {
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, data)
}

function writeJson(file, value) {
  writeFile(file, `${JSON.stringify(value, null, 2)}\n`)
}

/**
 * Blank throw-away DSH profile directory under os.tmpdir():
 *
 *   <root>/node_modules/<fake skin packages>
 *   <root>/imports/<directories for POST /import tests>
 *   <root>/silver-wolf-manager-state.json  (only when a test writes it)
 */
export function createBlankProfile() {
  const root = mkdtempSync(path.join(tmpdir(), 'sw-topic-profile-'))
  const nodeModules = path.join(root, 'node_modules')
  const importsRoot = path.join(root, 'imports')
  mkdirSync(nodeModules, { recursive: true })
  mkdirSync(importsRoot, { recursive: true })

  const addPackage = (dirName, { pkg, skin, files = {} } = {}) => {
    const dir = path.join(nodeModules, ...dirName.split('/'))
    mkdirSync(dir, { recursive: true })
    if (pkg !== undefined) {
      if (typeof pkg === 'string') writeFile(path.join(dir, 'package.json'), pkg)
      else writeJson(path.join(dir, 'package.json'), pkg)
    }
    if (skin !== undefined) {
      if (typeof skin === 'string') writeFile(path.join(dir, 'skin.json'), skin)
      else writeJson(path.join(dir, 'skin.json'), skin)
    }
    for (const [relative, data] of Object.entries(files)) writeFile(path.join(dir, relative), data)
    return dir
  }

  const addImport = (name, { pkg, skin, files = {} } = {}) => {
    const dir = path.join(importsRoot, name)
    mkdirSync(dir, { recursive: true })
    if (pkg !== undefined) {
      if (typeof pkg === 'string') writeFile(path.join(dir, 'package.json'), pkg)
      else writeJson(path.join(dir, 'package.json'), pkg)
    }
    if (skin !== undefined) {
      if (typeof skin === 'string') writeFile(path.join(dir, 'skin.json'), skin)
      else writeJson(path.join(dir, 'skin.json'), skin)
    }
    for (const [relative, data] of Object.entries(files)) writeFile(path.join(dir, relative), data)
    return dir
  }

  const stateFile = path.join(root, STATE_FILE_NAME)
  const writeState = (active, extra = {}) => {
    writeJson(stateFile, { version: 1, active, updatedAt: '2026-01-01T00:00:00.000Z', ...extra })
    return stateFile
  }
  const readState = () => JSON.parse(readFileSync(stateFile, 'utf8'))

  return {
    root,
    nodeModules,
    importsRoot,
    stateFile,
    addPackage,
    addImport,
    writeState,
    readState,
    cleanup() {
      rmSync(root, { recursive: true, force: true })
    },
  }
}

/**
 * Full fixture profile used by read-only tests. `heavyPreviews` adds the two
 * 8 MiB preview packages (only needed by the preview-size tests).
 */
export function createProfileFixture({ heavyPreviews = true } = {}) {
  const profile = createBlankProfile()
  const add = profile.addPackage

  add(MANAGER_PACKAGE, {
    pkg: { name: MANAGER_PACKAGE, version: '2.1.0', description: 'manager fixture' },
    skin: {
      id: MANAGER_ID,
      name: '银狼·像素骇入',
      nameEn: 'Silver Wolf // Pixel Intrusion',
      order: 20,
      preview: { dark: 'preview/dark.png' },
    },
    files: { 'preview/dark.png': pngBytes('manager-preview') },
  })

  add('@acme/dsh-skin-beta', {
    pkg: { name: '@acme/dsh-skin-beta', version: '0.1.0' },
    skin: { id: 'beta', name: 'Beta Skin', order: 5 },
  })

  add('dsh-skin-alpha', {
    pkg: { name: 'dsh-skin-alpha', version: '1.2.3', description: 'pkg description' },
    skin: {
      id: 'alpha',
      name: 'Alpha Skin',
      tagline: 'Alpha tagline',
      order: 10,
      preview: { dark: 'preview/a.png', light: 'preview/l.png' },
      dshCompatibility: '0.3.0rc4',
    },
    files: { 'preview/a.png': pngBytes('alpha-dark'), 'preview/l.png': pngBytes('alpha-light') },
  })

  // Two packages share the skin id "dup" (idConflict + 409 paths).
  add('dsh-skin-dup-a', {
    pkg: { name: 'dsh-skin-dup-a', version: '1.0.0' },
    skin: { id: 'dup', name: 'Dup A', order: 30 },
  })
  add('dsh-skin-dup-b', {
    pkg: { name: 'dsh-skin-dup-b', version: '1.0.0' },
    skin: { id: 'dup', name: 'Dup B', order: 31 },
  })

  add('dsh-skin-incompat', {
    pkg: { name: 'dsh-skin-incompat', version: '1.0.0' },
    skin: { id: 'incompat', name: 'Incompat Skin', order: 40 },
  })
  add('dsh-skin-notbundle', {
    pkg: { name: 'dsh-skin-notbundle', version: '1.0.0' },
    skin: { id: 'notbundle', name: 'NotBundle', order: 41 },
  })

  add('dsh-skin-escape', {
    pkg: { name: 'dsh-skin-escape', version: '1.0.0' },
    skin: { id: 'escape', name: 'Escape Skin', preview: { dark: '../secret.png' } },
  })

  add('dsh-skin-nobundle', {
    pkg: { name: 'dsh-skin-nobundle', version: '1.0.0' },
    skin: { id: 'nobundle', name: 'NoBundle', order: 'not-a-number' },
  })

  add('dsh-skin-nonremovable', {
    pkg: { name: 'dsh-skin-nonremovable', version: '1.0.0' },
    skin: { id: 'nonremovable', name: 'NonRemovable' },
  })

  add('dsh-skin-noorder', {
    pkg: { name: 'dsh-skin-noorder', version: '1.0.0' },
    skin: { id: 'noorder', name: 'NoOrder' },
  })

  // Preview selection / format fixtures.
  add('dsh-skin-pickprev', {
    pkg: { name: 'dsh-skin-pickprev', version: '1.0.0' },
    skin: {
      id: 'pickprev',
      name: 'PickPrev',
      preview: { light: 'preview/light.bmp', dark: 'preview/dark.png' },
    },
    files: { 'preview/light.bmp': pngBytes('pick-light-bmp'), 'preview/dark.png': pngBytes('pick-dark') },
  })
  add('dsh-skin-lightonly', {
    pkg: { name: 'dsh-skin-lightonly', version: '1.0.0' },
    skin: { id: 'lightonly', name: 'LightOnly', preview: { light: 'preview/light.webp' } },
    files: { 'preview/light.webp': pngBytes('lightonly-webp') },
  })
  add('dsh-skin-fallbackprev', {
    pkg: { name: 'dsh-skin-fallbackprev', version: '1.0.0' },
    skin: {
      id: 'fallbackprev',
      name: 'FallbackPrev',
      preview: { dark: 'preview/dark.bmp', light: 'preview/light.png' },
    },
    files: { 'preview/dark.bmp': pngBytes('fallback-bmp'), 'preview/light.png': pngBytes('fallback-light') },
  })
  add('dsh-skin-stringprev', {
    pkg: { name: 'dsh-skin-stringprev', version: '1.0.0' },
    skin: { id: 'stringprev', name: 'StringPrev', preview: 'preview/str.svg' },
    files: { 'preview/str.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>' },
  })
  add('dsh-skin-weirdprev', {
    pkg: { name: 'dsh-skin-weirdprev', version: '1.0.0' },
    skin: { id: 'weirdprev', name: 'WeirdPrev', preview: { dark: 'preview/p.bmp' } },
    files: { 'preview/p.bmp': pngBytes('weird-bmp') },
  })
  add('dsh-skin-missingprev', {
    pkg: { name: 'dsh-skin-missingprev', version: '1.0.0' },
    skin: { id: 'missingprev', name: 'MissingPrev', preview: { dark: 'preview/none.png' } },
  })

  if (heavyPreviews) {
    add('dsh-skin-bigprev', {
      pkg: { name: 'dsh-skin-bigprev', version: '1.0.0' },
      skin: { id: 'bigprev', name: 'BigPrev', preview: { dark: 'preview/big.png' } },
      files: { 'preview/big.png': Buffer.alloc(MAX_PREVIEW_BYTES + 1, 0x61) },
    })
    add('dsh-skin-maxprev', {
      pkg: { name: 'dsh-skin-maxprev', version: '1.0.0' },
      skin: { id: 'maxprev', name: 'MaxPrev', preview: { dark: 'preview/max.png' } },
      files: { 'preview/max.png': Buffer.alloc(MAX_PREVIEW_BYTES, 0x62) },
    })
  }

  add('dsh-skin-noid', {
    pkg: { name: 'dsh-skin-noid', version: '1.0.0' },
    skin: { name: 'NoId' },
  })

  // Packages that must be skipped entirely by the scanner.
  add('dsh-skin-noskin', { pkg: { name: 'dsh-skin-noskin', version: '1.0.0' } })
  add('dsh-skin-badjson', {
    pkg: { name: 'dsh-skin-badjson', version: '1.0.0' },
    skin: '{ not valid json',
  })
  add('dsh-skin-arrayskin', {
    pkg: { name: 'dsh-skin-arrayskin', version: '1.0.0' },
    skin: '[]',
  })
  add('.hidden', {
    pkg: { name: 'dsh-skin-hidden', version: '1.0.0' },
    skin: { id: 'hidden', name: 'Hidden' },
  })

  // Non-directory entries in node_modules must be ignored.
  writeFile(path.join(profile.nodeModules, 'README.txt'), 'not a package\n')
  writeFile(path.join(profile.nodeModules, '@acme', 'readme.txt'), 'not a package\n')

  // Preview escape target outside every package.
  writeFile(path.join(profile.root, 'secret.png'), pngBytes('secret'))

  // Directories used by POST /import (kept outside node_modules so /list never sees them).
  const imports = {
    valid: profile.addImport('valid', {
      pkg: {
        name: 'dsh-skin-imported',
        version: '1.0.0',
        dsh: { bundle: { patch: './cordis.patch.yml' } },
      },
      skin: { id: 'imported', name: 'Imported Skin' },
      files: { 'cordis.patch.yml': '- insert:\n    - id: ui-skin-imported\n      name: dsh-skin-imported\n' },
    }),
    nopatch: profile.addImport('nopatch', {
      pkg: { name: 'dsh-skin-nopatch', version: '1.0.0' },
      skin: { id: 'nopatch', name: 'NoPatch' },
    }),
    manager: profile.addImport('manager', {
      pkg: {
        name: MANAGER_PACKAGE,
        version: '9.9.9',
        dsh: { bundle: { patch: './cordis.patch.yml' } },
      },
      skin: { id: MANAGER_ID, name: 'Manager Copy' },
      files: { 'cordis.patch.yml': '- insert: []\n' },
    }),
    noskin: profile.addImport('noskin', { pkg: { name: 'dsh-skin-noskin-import', version: '1.0.0' } }),
    nopkg: profile.addImport('nopkg', {}),
    badpkg: profile.addImport('badpkg', {
      pkg: '{ broken json',
      skin: { id: 'badpkg', name: 'BadPkg' },
    }),
    badskin: profile.addImport('badskin', {
      pkg: { name: 'dsh-skin-badskin', version: '1.0.0', dsh: { bundle: { patch: './cordis.patch.yml' } } },
      skin: '["not","an","object"]',
      files: { 'cordis.patch.yml': '- insert: []\n' },
    }),
    badname: profile.addImport('badname', {
      pkg: { name: 'Bad Name!', version: '1.0.0', dsh: { bundle: { patch: './cordis.patch.yml' } } },
      skin: { id: 'badname', name: 'BadName' },
      files: { 'cordis.patch.yml': '- insert: []\n' },
    }),
    badpatch: profile.addImport('badpatch', {
      pkg: { name: 'dsh-skin-badpatch', version: '1.0.0', dsh: { bundle: { patch: 123 } } },
      skin: { id: 'badpatch', name: 'BadPatch' },
    }),
    ghostpatch: profile.addImport('ghostpatch', {
      pkg: { name: 'dsh-skin-ghostpatch', version: '1.0.0', dsh: { bundle: { patch: './missing.yml' } } },
      skin: { id: 'ghostpatch', name: 'GhostPatch' },
    }),
    outsidepatch: profile.addImport('outsidepatch', {
      pkg: { name: 'dsh-skin-outsidepatch', version: '1.0.0', dsh: { bundle: { patch: '../outside.yml' } } },
      skin: { id: 'outsidepatch', name: 'OutsidePatch' },
    }),
    dirpatch: profile.addImport('dirpatch', {
      pkg: { name: 'dsh-skin-dirpatch', version: '1.0.0', dsh: { bundle: { patch: './patchdir' } } },
      skin: { id: 'dirpatch', name: 'DirPatch' },
      files: { 'patchdir/keep.txt': 'a directory, not a patch file\n' },
    }),
  }
  writeFile(path.join(profile.root, 'outside.yml'), '- insert: []\n')

  return { ...profile, imports }
}

/** Fake listBundles() records for the base fixture profile. */
export function baseBundles() {
  return [
    { name: MANAGER_PACKAGE, enabled: true, removable: true },
    { name: '@acme/dsh-skin-beta', enabled: false, removable: true },
    { name: 'dsh-skin-alpha', enabled: false, removable: true },
    { name: 'dsh-skin-dup-a', enabled: false, removable: true },
    { name: 'dsh-skin-dup-b', enabled: false, removable: true },
    { name: 'dsh-skin-incompat', enabled: false, removable: true, error: { code: 'incompatible-version' } },
    { name: 'dsh-skin-notbundle', enabled: false, removable: true, error: { code: 'not-bundle' } },
    { name: 'dsh-skin-nonremovable', enabled: true, removable: false },
  ]
}

/** Only the manager bundle is reported enabled (no third-party skin active). */
export function managerOnlyBundles() {
  return [{ name: MANAGER_PACKAGE, enabled: true, removable: true }]
}

/** baseBundles() with the named packages flipped to enabled:true. */
export function bundlesWithEnabled(...names) {
  return baseBundles().map((bundle) => (names.includes(bundle.name) ? { ...bundle, enabled: true } : bundle))
}

/** baseBundles() where only the named packages are enabled (others disabled). */
export function bundlesWithOnly(...names) {
  return baseBundles().map((bundle) => ({ ...bundle, enabled: names.includes(bundle.name) }))
}

/**
 * Minimal IncomingMessage stand-in: method/url/headers, EventEmitter
 * (`on/off/resume` as the v2.1.0 host reads bodies), plus an async iterator
 * fallback. Body chunks are delivered in a microtask after the handler attaches
 * its listeners.
 */
export function createFakeReq({ method = 'GET', url = '/', headers = {}, body, encrypted = false, fail = null } = {}) {
  const req = new EventEmitter()
  req.method = method
  req.url = url
  req.headers = headers
  req.socket = { encrypted }
  req.resumed = false
  req.resume = () => {
    req.resumed = true
  }
  const chunks =
    body === undefined || body === null
      ? []
      : [Buffer.isBuffer(body) ? body : Buffer.from(String(body), 'utf8')]
  req[Symbol.asyncIterator] = async function* () {
    for (const chunk of chunks) yield chunk
  }
  queueMicrotask(() => {
    if (fail === 'error') {
      if (req.listenerCount('error') > 0) req.emit('error', new Error('fake request error'))
      return
    }
    if (fail === 'aborted') {
      if (req.listenerCount('aborted') > 0) req.emit('aborted')
      return
    }
    for (const chunk of chunks) req.emit('data', chunk)
    req.emit('end')
  })
  return req
}

/** Minimal ServerResponse stand-in. */
export function createFakeRes() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    headersSent: false,
    ended: false,
    writableEnded: false,
    destroyed: false,
    writeHead(status, headers = {}) {
      this.statusCode = status
      this.headers = headers
      this.headersSent = true
    },
    end(body) {
      this.body = body
      this.ended = true
      this.writableEnded = true
    },
    destroy() {
      this.destroyed = true
      this.writableEnded = true
    },
  }
}

/**
 * Fake Cordis-like ctx + webServer + pluginManager for apply(ctx) from lib/index.js.
 *
 * `inject(deps, cb)` only invokes cb when every dependency is present, mirroring
 * Cordis' "park the plugin until providers exist" behaviour for missing services.
 * `effect(fn, label)` runs fn immediately and records its disposer.
 */
export function createHarness(options = {}) {
  const {
    profileDir,
    bundles = baseBundles(),
    includePluginManager = true,
    includeWebServer = true,
    pluginManager: overrides = {},
  } = options

  const profileContext = 'profileContext' in options
    ? options.profileContext
    : (profileDir ? { dir: profileDir } : undefined)

  const log = {
    injectCalls: [],
    effects: [],
    registers: [],
    unregisters: [],
    calls: [],
  }

  const routes = new Map()

  // Mirrors the host's OK_APPLICATIONS check closely enough to decide whether a
  // (possibly overridden) ChangeResult should update the fake bundle list.
  const succeeded = (result) => {
    if (result === null || result === undefined) return false
    const value = typeof result === 'object' && result.value !== null && typeof result.value === 'object' ? result.value : result
    if (value === null || typeof value !== 'object') return false
    if (value.error !== null && typeof value.error === 'object') return false
    if ('application' in value) {
      return ['applied', 'restart-required', 'overridden'].includes(value.application)
    }
    return true
  }

  const webServer = {
    register(spec) {
      log.registers.push({ path: spec.path, kind: spec.kind })
      routes.set(spec.path, spec)
      return () => {
        routes.delete(spec.path)
        log.unregisters.push(spec.path)
      }
    },
  }

  const pluginManager = {
    async listBundles() {
      log.calls.push(['listBundles'])
      if (typeof overrides.listBundles === 'function') return overrides.listBundles()
      return bundles
    },
    async setBundleEnabled(name, enabled) {
      log.calls.push(['setBundleEnabled', name, enabled])
      const result = typeof overrides.setBundleEnabled === 'function'
        ? await overrides.setBundleEnabled(name, enabled)
        : { application: 'applied' }
      // Keep the fake bundle state in sync with successful switches so a
      // follow-up request (or the lock-serialized second request) sees the
      // effect of the first one, like the real pluginManager would.
      if (succeeded(result)) {
        const bundle = bundles.find((item) => item.name === name)
        if (bundle !== undefined) bundle.enabled = enabled
      }
      return result
    },
    async installBundle(dir, installOptions) {
      log.calls.push(['installBundle', dir, installOptions])
      if (typeof overrides.installBundle === 'function') return overrides.installBundle(dir, installOptions)
      return { application: 'applied' }
    },
    async removeBundle(name) {
      log.calls.push(['removeBundle', name])
      const result = typeof overrides.removeBundle === 'function'
        ? await overrides.removeBundle(name)
        : { application: 'applied' }
      if (succeeded(result)) {
        const index = bundles.findIndex((item) => item.name === name)
        if (index >= 0) bundles.splice(index, 1)
      }
      return result
    },
  }

  const services = {}
  if (includeWebServer) services.webServer = webServer
  if (includePluginManager) services.pluginManager = pluginManager
  if (profileContext !== undefined) services.profileContext = profileContext

  function makeCtx() {
    return {
      inject(deps, callback) {
        log.injectCalls.push([...deps])
        if (deps.every((name) => services[name] !== undefined)) callback(makeCtx())
      },
      effect(fn, label) {
        const dispose = fn()
        log.effects.push({ label, dispose })
        return dispose
      },
      get(name) {
        return services[name]
      },
    }
  }

  /**
   * Dispatch a request to the registered prefix route with the longest match.
   * Manager handlers receive `(req, res, peer)`; the default peer is an owner
   * principal. Pass `peer: null` / `peer: {principal:{kind:'guest'}}` to test
   * rejection. Returns { routed: false } when no route claims the URL.
   */
  async function request({ method = 'GET', url = '/', headers = {}, body, origin, peer = OWNER_PEER, encrypted, fail } = {}) {
    let matched = null
    for (const [prefix, spec] of routes) {
      if (url === prefix || url.startsWith(`${prefix}/`) || url.startsWith(`${prefix}?`)) {
        if (matched === null || prefix.length > matched.prefix.length) matched = { prefix, spec }
      }
    }
    if (matched === null) {
      return { routed: false, statusCode: 404, headers: {}, body: undefined, headersSent: false }
    }
    const finalHeaders = { host: HOST, ...headers }
    if (origin !== undefined) finalHeaders.origin = origin
    const req = createFakeReq({ method, url, headers: finalHeaders, body, encrypted: encrypted === true, fail })
    const res = createFakeRes()
    await matched.spec.handler(req, res, peer)
    res.routed = true
    res.req = req
    return res
  }

  const json = (res) => {
    if (typeof res.body !== 'string') throw new Error(`expected JSON string body, got ${typeof res.body}`)
    return JSON.parse(res.body)
  }

  const mutations = () => log.calls.filter(([method]) => method !== 'listBundles')

  return { ctx: makeCtx(), routes, log, pluginManager, services, request, json, mutations }
}
