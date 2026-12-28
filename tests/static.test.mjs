// Static consistency checks for dsh-skin-silver-wolf-topic v2.1.0.
// No browser / DOM is needed: these tests read the packaged files and verify
// that version numbers, manifests, asset whitelists, CSS rules and the
// client/host contract agree with each other and with the documentation.
//
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'

import { apply } from './plugin-entry.mjs'
import { MANAGER_PACKAGE, PLUGIN_DIR } from './helpers.mjs'

const read = (...parts) => readFileSync(path.join(PLUGIN_DIR, ...parts), 'utf8')
const exists = (...parts) => existsSync(path.join(PLUGIN_DIR, ...parts))

const pkg = JSON.parse(read('package.json'))
const skin = JSON.parse(read('skin.json'))
const screenshots = JSON.parse(read('screenshots.json'))
const clientSource = read('lib', 'client.js')
const hostSource = read('lib', 'index.js')
const css = read('skin.css')
const readme = read('README.md')
const install = read('INSTALL.md')
const changelog = read('CHANGELOG.md')
const patchYml = read('cordis.patch.yml')

const clientVersion = clientSource.match(/const VERSION = '([^']+)'/)?.[1]
const cssHeaderVersion = css.match(/\(v(\d+\.\d+\.\d+)\)/)?.[1]
const cssBaseline = css.match(/Verified against DSH Desktop (\d+\.\d+\.\d+-rc\.\d+)/)?.[1]
const compat = skin.dshCompatibility
const compatDashed = typeof compat === 'string' ? compat.replace(/^(\d+\.\d+\.\d+)rc(\d+)$/, '$1-rc.$2') : ''
const coveredByFiles = (entry) => pkg.files.some((f) => entry === f || entry.startsWith(`${f}/`))

function walkFiles(relativeDir) {
  const absolute = path.join(PLUGIN_DIR, relativeDir)
  return readdirSync(absolute, { withFileTypes: true }).flatMap((entry) => {
    const child = path.join(relativeDir, entry.name).replaceAll('\\', '/')
    return entry.isDirectory() ? walkFiles(child) : [child]
  })
}

describe('static: version and compatibility', () => {
  test('package.json version, client VERSION and the skin.css header agree', () => {
    assert.match(pkg.version, /^\d+\.\d+\.\d+$/)
    assert.equal(pkg.version, '2.1.1')
    assert.equal(clientVersion, pkg.version)
    assert.equal(cssHeaderVersion, pkg.version)
  })

  test('skin.json dshCompatibility matches the CSS verification baseline and engines.dsh', () => {
    assert.equal(compat, '0.4.0rc1')
    assert.equal(compatDashed, '0.4.0-rc.1')
    assert.equal(cssBaseline, compatDashed, 'skin.css header "Verified against DSH Desktop …"')
    assert.ok(typeof pkg.engines?.dsh === 'string' && pkg.engines.dsh.length > 0, 'engines.dsh must be declared')
    assert.equal(pkg.engines.dsh.replace(/^[\^~]/, ''), compatDashed, 'engines.dsh must match dshCompatibility')
  })

  test('skin.json identity matches package name, client constants and the bundle patch', () => {
    assert.equal(skin.package, pkg.name)
    assert.equal(pkg.name, MANAGER_PACKAGE)
    assert.equal(skin.id, 'silver-wolf')
    assert.equal(skin.bodyAttr, 'data-dsh-silver-wolf')
    assert.ok(clientSource.includes("const ATTR = 'data-dsh-silver-wolf'"))
    assert.ok(clientSource.includes("const SKIN_ID = 'silver-wolf'"))
    assert.ok(clientSource.includes("const MANAGER_ACTIVE_KEY = 'dsh.skin-manager.active.v1'"))
    assert.equal(skin.wiring.id, 'ui-skin-silver-wolf')
    assert.match(patchYml, /-\s+id:\s*ui-skin-silver-wolf/)
    assert.match(patchYml, new RegExp(`name:\\s*'?${pkg.name}'?`))
  })

  test('every file referenced by skin.json and screenshots.json exists on disk', () => {
    for (const [key, relative] of Object.entries(skin.preview)) {
      assert.ok(exists(relative), `preview.${key}: ${relative}`)
    }
    for (const [key, relative] of Object.entries(skin.assets)) {
      assert.ok(exists(relative), `assets.${key}: ${relative}`)
    }
    for (const relative of screenshots) {
      assert.ok(exists(relative), `screenshots.json: ${relative}`)
    }
  })

  test('package.json main/icon/exports/files/dsh manifest point at real files', () => {
    assert.ok(exists(pkg.main), pkg.main)
    assert.ok(exists(pkg.icon), pkg.icon)
    for (const target of Object.values(pkg.exports)) {
      assert.ok(exists(target.replace(/^\.\//, '')), target)
    }
    for (const entry of pkg.files) {
      assert.ok(exists(entry), `files entry: ${entry}`)
    }
    assert.ok(exists(pkg.dsh.bundle.patch.replace(/^\.\//, '')), 'dsh.bundle.patch')
    assert.equal(pkg.dsh.client.platform, 'web')
    assert.equal(pkg.dsh.client.immediately, true)
    assert.deepEqual(pkg.dsh.client.inject, [])
  })

  test(
    'README / INSTALL / CHANGELOG are synced to the 2.1.0 version and 0.4.0-rc.1 baseline',
    () => {
      assert.ok(readme.includes(`**${pkg.version}**`), 'README current-version line')
      assert.ok(readme.includes(`**Desktop ${compatDashed}**`), 'README environment table')
      assert.ok(readme.includes(`DSH-${compatDashed.replace('-rc.', '--rc.')}`), 'README DSH badge')
      assert.ok(install.includes(`（${pkg.version}）`), 'INSTALL expected version')
      assert.ok(install.includes(`\`${compat}\``), 'INSTALL expected dshCompatibility')
      assert.ok(changelog.includes(`| ${pkg.version} | ${compatDashed} |`), 'CHANGELOG compatibility table')
    },
  )

  test(
    'screenshots.json entries are covered by package.json files',
    () => {
      for (const relative of screenshots) {
        assert.ok(coveredByFiles(relative), `screenshots.json entry not shipped: ${relative}`)
      }
    },
  )
})

describe('static: host asset whitelist', () => {
  const block = hostSource.match(/const ASSETS = new Map\(\[([\s\S]*?)\]\)/)?.[1]
  const entries = block === undefined
    ? []
    : [...block.matchAll(/\['([^']+)',\s*'([^']+)'\]/g)].map((m) => [m[1], m[2]])
  const whitelist = new Set(entries.map(([file]) => file))

  test('the whitelist has 6 entries, each file exists with the declared content type and is shipped', () => {
    assert.equal(entries.length, 6)
    const typeByExt = {
      css: 'text/css; charset=utf-8',
      png: 'image/png',
      webp: 'image/webp',
      svg: 'image/svg+xml',
    }
    for (const [file, type] of entries) {
      assert.ok(exists(file), `whitelisted asset missing on disk: ${file}`)
      const ext = path.extname(file).slice(1)
      assert.equal(type, typeByExt[ext], `content type for ${file}`)
      assert.ok(coveredByFiles(file), `whitelisted asset not covered by package.json files: ${file}`)
    }
  })

  test('every asset the client requests is whitelisted; private originals and the legacy png are not', () => {
    for (const referenced of [
      'skin.css',
      'assets/silver-wolf-chat.webp',
      'assets/hack/child_window_logo.png',
      'assets/hack/main_window_logo.svg',
    ]) {
      assert.ok(whitelist.has(referenced), `client references ${referenced} but host does not serve it`)
      assert.ok(clientSource.includes(referenced), `expected client reference to ${referenced}`)
    }
    assert.equal(clientSource.includes('assets/silver-wolf-chat.png'), false, 'client must not reference the legacy png')
    assert.equal(whitelist.has('assets/silver-wolf-chat.png'), false, 'legacy png must not be served')
    const assetFiles = walkFiles('assets')
    for (const file of assetFiles.filter((f) => f.startsWith('assets/original/'))) {
      assert.equal(whitelist.has(file), false, `source original must stay private: ${file}`)
    }
  })

  test('host route constants match the URLs the client builds', () => {
    assert.ok(hostSource.includes("const ASSET_ROUTE = '/skin-assets/silver-wolf'"))
    assert.ok(hostSource.includes("const MANAGER_ROUTE = '/api/skin-manager'"))
    assert.ok(hostSource.includes("const MANAGER_PACKAGE = 'dsh-skin-silver-wolf-topic'"))
    assert.ok(hostSource.includes("const OFFICIAL_ID = 'official'"))
    assert.ok(clientSource.includes('skin-assets/silver-wolf/skin.css?v=${VERSION}'))
    assert.ok(clientSource.includes("new URL('skin-assets/silver-wolf/', document.baseURI)"))
    assert.ok(clientSource.includes("new URL('api/skin-manager/', document.baseURI)"))
    assert.ok(clientSource.includes("const OFFICIAL_ID = 'official'"))
  })
})

describe('static: client/host contract and CSS', () => {
  test('client.js parses as a classic script and keeps the module-loader envelope', () => {
    assert.doesNotThrow(() => new vm.Script(clientSource, { filename: 'lib/client.js' }))
    assert.ok(clientSource.startsWith('window.__ModuleLoader__.load({'))
    assert.ok(clientSource.includes("id: 'dsh-skin-silver-wolf-topic'"))
    const injectMatch = clientSource.match(/exports\.inject = \[([^\]]*)\];/)
    assert.ok(injectMatch, 'exports.inject array expected')
    const injected = [...injectMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
    for (const service of ['slots', 'uiWorkspace', 'sessions', 'uiSession']) {
      assert.ok(injected.includes(service), `client must inject ${service}`)
    }
    assert.ok(clientSource.includes('exports.apply = apply;'))
  })

  test('host exports apply()', () => {
    assert.equal(typeof apply, 'function')
    assert.ok(hostSource.includes('export { apply }'))
  })

  test('manager endpoints and request body keys used by the client exist on the host', () => {
    for (const endpoint of ['list', 'preview', 'activate', 'import', 'uninstall']) {
      assert.ok(hostSource.includes(`\${MANAGER_ROUTE}/${endpoint}`), `host endpoint ${endpoint}`)
    }
    for (const call of ["managerRequest('list')", "managerRequest('activate'", "managerRequest('import'", "managerRequest('uninstall'"]) {
      assert.ok(clientSource.includes(call), `client call ${call}`)
    }
    for (const body of [
      'const payload = { active: id }',
      'payload.package = packageName',
      'JSON.stringify(payload)',
      'JSON.stringify({ active: OFFICIAL_ID })',
      'JSON.stringify({ path: directory })',
      'JSON.stringify({ id: skin.id, package: skin.package })',
    ]) {
      assert.ok(clientSource.includes(body), `client body ${body}`)
    }
    // host reads the same selector keys
    for (const selector of ['body.package', 'body.active', 'body.path', 'body.id']) {
      assert.ok(hostSource.includes(selector), `host selector ${selector}`)
    }
  })

  test('client settings keys, body attributes, section id/order and hack limits match the v2.1.0 contract', () => {
    for (const key of ['hackEnabled:', 'wallpaperEnabled:', 'wallpaperOpacity:', 'wallpaperPosition:', 'accent:', 'motion:']) {
      assert.ok(clientSource.includes(key), `missing settings key ${key}`)
    }
    assert.ok(clientSource.includes('data-sw-accent'))
    assert.ok(clientSource.includes('data-sw-motion'))
    assert.ok(clientSource.includes("const MANAGER_SECTION_ID = 'skins'"))
    assert.ok(clientSource.includes("name: 'settings.section'"))
    assert.match(clientSource, /id:\s*MANAGER_SECTION_ID,\s*\n\s*order:\s*20,/)
    assert.ok(clientSource.includes('const HACK_MAX_DEFAULT = 18'))
    assert.ok(clientSource.includes('const HACK_MAX_LIMIT = 40'))
    assert.ok(clientSource.includes('const HACK_MAX_MIN = 1'))
    assert.equal(/\bHACK_MAX_WINDOWS\b/.test(clientSource), false, 'dead HACK_MAX_WINDOWS constant must stay removed')
    assert.ok(readme.includes('id=skins'))
    assert.ok(readme.includes('order=20'))
    assert.ok(readme.includes('1–40，默认 18'))
  })

  test('skin.css uses the new _primary/_outline selectors and carries no dead hash selectors', () => {
    assert.equal(/_primary_|_outline_/.test(css), false, 'old *_primary_ / *_outline_ suffix selectors must be gone')
    assert.match(css, /\[class\*="[^"]*_primary"\]/, 'new _primary selector expected')
    assert.match(css, /\[class\*="[^"]*_outline"\]/, 'new _outline selector expected')
    for (const dead of ['j_8BDW_', 'wcInkW', 'NYOO6G_']) {
      assert.equal(css.includes(dead), false, `dead hash selector still present: ${dead}`)
    }
  })

  test('skin.css focus rings are blue, bg-overlay is defined once, no scrollbar-color property, new data-sw attributes present', () => {
    const focusBlocks = [...css.matchAll(/:focus-visible\s*\{([^}]*)\}/g)].map((m) => m[1])
    assert.ok(focusBlocks.length >= 2, 'expected focus-visible blocks')
    for (const block of focusBlocks) {
      assert.equal(/--sw-pink/.test(block), false, `focus-visible block must not use pink: ${block}`)
    }
    const outlines = focusBlocks.flatMap((block) => [...block.matchAll(/outline:\s*([^;]+);/g)].map((m) => m[1]))
    assert.ok(outlines.some((value) => value.includes('--sw-blue-500')), 'blue focus outline expected')
    for (const value of outlines) {
      assert.match(value, /--sw-blue-500|Highlight|none/, `unexpected focus outline: ${value}`)
    }
    assert.equal((css.match(/--dsw-alias-bg-overlay\s*:/g) || []).length, 1, '--dsw-alias-bg-overlay must be defined exactly once')
    assert.equal(/(^|[\s;{])scrollbar-color\s*:/m.test(css), false, 'scrollbar-color property must not be declared')
    assert.ok(css.includes('::-webkit-scrollbar'), 'webkit scrollbar styling expected')
    assert.ok(css.includes('data-sw-accent'))
    assert.ok(css.includes('data-sw-motion'))
  })

  test('composer editor shows no underline/box-shadow when focused or selected (2.1.1 regression)', () => {
    const editorFocusRule = css.match(/\[data-composer-card\]\s+:is\(\[contenteditable="true"\],\s*textarea\):focus[\s\S]*?\{([^}]*)\}/)
    assert.ok(editorFocusRule, 'expected composer editor focus rule')
    assert.match(editorFocusRule[1], /box-shadow:\s*none\s*!important/, 'editor focus must clear box-shadow')
    assert.equal(/inset\s+0\s+-2px|--sw-cyan/.test(editorFocusRule[1]), false, 'editor focus rule must not draw a cyan underline')
  })

  test('skin.css url() references exist and no external resources are loaded', () => {
    const urls = [...css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)].map((m) => m[2].trim())
    assert.deepEqual(urls, ['./assets/silver-wolf-badge.png'])
    for (const ref of urls) {
      assert.equal(/^(https?:)?\/\//.test(ref), false, `external url: ${ref}`)
      assert.ok(exists(ref.replace(/^\.\//, '')), `missing css asset: ${ref}`)
    }
    assert.equal(/@import\b/.test(css), false, 'no @import allowed')
    assert.equal(/https?:\/\//.test(css), false, 'no external URLs allowed')
    assert.equal(/\bdata:/.test(css), false, 'no data: URIs in stylesheet')
  })

  test('README claims about the bundled manager remain true (no legacy dependency, bundle patch inserts one row)', () => {
    assert.equal(/dsh-skin-manager/.test(patchYml), false)
    const insertRows = [...patchYml.matchAll(/^\s*-\s+id:\s*\S+/gm)]
    assert.equal(insertRows.length, 1)
    assert.equal('dependencies' in pkg, false)
  })
})
