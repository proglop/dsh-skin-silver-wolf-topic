import { createHash } from 'node:crypto'
import { readFile, readdir, realpath, rename, stat, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ASSET_ROUTE = '/skin-assets/silver-wolf'
const MANAGER_ROUTE = '/api/skin-manager'
const MANAGER_PACKAGE = 'dsh-skin-silver-wolf-topic'
const SELF_SKIN_ID = 'silver-wolf'
const OFFICIAL_ID = 'official'
const ASSET_ROOT = new URL('../', import.meta.url)
const PACKAGE_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const PROFILE_DIR =
  typeof process.env.DSH_PROFILE_DIR === 'string' && process.env.DSH_PROFILE_DIR.trim() !== ''
    ? path.resolve(process.env.DSH_PROFILE_DIR.trim())
    : null

const MAX_JSON_BYTES = 64 * 1024
const MAX_PREVIEW_BYTES = 8 * 1024 * 1024
const SCAN_TTL_MS = 2000
const PREVIEW_TTL_MS = 3000
const STATE_FILE_NAME = 'silver-wolf-manager-state.json'

/**
 * Error carrying the HTTP status the manager API should answer with. Anything
 * that is not an HttpError is treated as an unexpected failure (HTTP 500) and
 * never echoed back verbatim.
 */
class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'SilverWolfHttpError'
    this.status = status
  }
}

/**
 * Find the profile's own node_modules. `profileContext.dir` is the runtime
 * source of truth; env/path fallbacks keep the package testable when the host
 * context is unavailable.
 */
function nodeModulesFor(profileContext) {
  if (
    profileContext !== null &&
    typeof profileContext === 'object' &&
    typeof profileContext.dir === 'string' &&
    profileContext.dir.length > 0
  ) {
    return path.join(path.resolve(profileContext.dir), 'node_modules')
  }
  if (PROFILE_DIR !== null) return path.join(PROFILE_DIR, 'node_modules')
  const here = path.dirname(PACKAGE_ROOT)
  return path.basename(here) === 'node_modules' ? here : path.join(here, 'node_modules')
}

/** Public package assets only. Never derive a path from the request URL. */
const ASSETS = new Map([
  ['skin.css', 'text/css; charset=utf-8'],
  ['assets/silver-wolf-chat.webp', 'image/webp'],
  ['assets/silver-wolf-badge.png', 'image/png'],
  ['assets/icons/silver-wolf.png', 'image/png'],
  ['assets/hack/child_window_logo.png', 'image/png'],
  ['assets/hack/main_window_logo.svg', 'image/svg+xml'],
])

const IMAGE_TYPES = new Map([
  ['png', 'image/png'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['webp', 'image/webp'],
  ['gif', 'image/gif'],
  ['svg', 'image/svg+xml'],
])

const etags = new Map()
/** Packaged bytes are immutable for the lifetime of the profile load. */
const assetBytes = new Map()
/** node_modules dir -> { expires, entries } for the file-system part of a scan. */
const scanCache = new Map()
/** `${nodeModules}\0${package}` -> decoded preview payload. */
const previewCache = new Map()
/** node_modules dir -> { active: string | null } last known manager state. */
const stateCache = new Map()
/** Serialize mutating manager operations so two switches cannot interleave. */
let managerQueue = Promise.resolve()

function withManagerLock(task) {
  const run = managerQueue.then(task, task)
  managerQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

function digestOf(file, bytes) {
  const cached = etags.get(file)
  if (cached !== undefined) return cached
  const digest = `"${createHash('sha256').update(bytes).digest('hex').slice(0, 24)}"`
  etags.set(file, digest)
  return digest
}

function send(res, status, headers = {}, body) {
  res.writeHead(status, headers)
  res.end(body)
}

function sendJson(res, status, value) {
  const body = JSON.stringify(value)
  send(
    res,
    status,
    {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Length': Buffer.byteLength(body),
      'X-Content-Type-Options': 'nosniff',
    },
    body,
  )
}

function sendError(res, status, message, extraHeaders = {}) {
  sendJson(res, status, { error: message })
}

function sendMethodNotAllowed(res, allow) {
  const body = JSON.stringify({ error: '不支持的请求方法' })
  send(
    res,
    405,
    {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Length': Buffer.byteLength(body),
      'X-Content-Type-Options': 'nosniff',
      Allow: allow,
    },
    body,
  )
}

/** Normalize a PluginManager ChangeResult (direct or Remote-wrapped). */
function resultValue(result) {
  if (result !== null && typeof result === 'object' && 'value' in result) {
    return result.value
  }
  return result
}

function resultError(result) {
  const value = resultValue(result)
  return value !== null && typeof value === 'object' && value.error !== null && typeof value.error === 'object'
    ? value.error
    : null
}

function resultApplication(result) {
  const value = resultValue(result)
  return value !== null && typeof value === 'object' && typeof value.application === 'string'
    ? value.application
    : null
}

function resultRestartReason(result) {
  const value = resultValue(result)
  return value !== null && typeof value === 'object' && typeof value.restartReason === 'string'
    ? value.restartReason
    : null
}

const MANAGER_ERROR_TEXT = new Map([
  ['stop-profile', '请先完全退出 DSH 并重新打开，然后再试一次'],
  ['not-bundle', '这个包不是可切换的 DSH 组合包'],
  ['already-installed', '这个皮肤已经安装过了'],
  ['not-removable', '这个皮肤包不允许卸载'],
  ['management-required', '这个包由 DSH 管理，不能在皮肤管理器里修改'],
  ['bundle-in-use', '皮肤正在使用中，请先切换后再操作'],
  ['invalid-spec', '皮肤包的安装来源无效'],
  ['unsupported-platform', '这个皮肤不支持当前平台'],
  ['incompatible-version', '这个皮肤与当前 DSH 版本不兼容'],
])

function truncateDiagnostic(text) {
  const flat = String(text).replace(/\x1b\[[0-9;]*m/g, '').trim()
  return flat.length > 600 ? `${flat.slice(0, 600)}…` : flat
}

function managerFailure(error) {
  if (error instanceof HttpError) return error
  if (error === null || typeof error !== 'object') return new HttpError(500, '皮肤管理操作失败')
  const code = typeof error.code === 'string' ? error.code : ''
  if (code === 'operation-error') {
    const diagnostic = typeof error.diagnostic === 'string' ? truncateDiagnostic(error.diagnostic) : ''
    return new HttpError(500, diagnostic || '皮肤管理操作失败')
  }
  if (code === 'incompatible-version' && Array.isArray(error.incompatible) && error.incompatible.length > 0) {
    const names = error.incompatible
      .map((item) => (typeof item === 'string' ? item : typeof item?.name === 'string' ? item.name : ''))
      .filter(Boolean)
      .slice(0, 3)
    if (names.length > 0) return new HttpError(409, `这个皮肤与当前 DSH 版本不兼容：${names.join('、')}`)
  }
  if (code && MANAGER_ERROR_TEXT.has(code)) return new HttpError(409, MANAGER_ERROR_TEXT.get(code))
  if (code) return new HttpError(409, `皮肤管理操作失败：${code}`)
  // Never echo arbitrary exception text (filesystem paths, errno strings,
  // stack-adjacent details) back to the client. Expected failures carry a
  // `code`/`diagnostic` and are mapped above; the raw error is logged by the
  // route handler.
  return new HttpError(500, '皮肤管理操作失败')
}

const OK_APPLICATIONS = new Set(['applied', 'restart-required', 'overridden'])

function assertManagerResult(result) {
  const value = resultValue(result)
  if (value === undefined || value === null) {
    throw new HttpError(502, '皮肤管理操作没有返回结果')
  }
  const error = resultError(result)
  if (error !== null) throw managerFailure(error)
  const application = resultApplication(result)
  if (application === null) {
    if (typeof value === 'object' && 'application' in value) {
      throw new HttpError(502, '皮肤管理操作返回了未知状态')
    }
    return
  }
  if (OK_APPLICATIONS.has(application)) return
  if (application === 'cancelled') throw new HttpError(409, '操作已取消')
  throw new HttpError(409, '皮肤管理操作失败')
}

function sameOrigin(req) {
  const origin = req.headers.origin
  if (origin === undefined) return true
  try {
    const parsed = new URL(origin)
    const host = req.headers.host
    if (typeof host !== 'string' || host.length === 0) return false
    if (parsed.host !== host) return false
    const expectedProtocol = req.socket && req.socket.encrypted ? 'https:' : 'http:'
    return parsed.protocol === expectedProtocol
  } catch {
    return false
  }
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let settled = false
    const finish = (fn, value) => {
      if (settled) return
      settled = true
      req.off('data', onData)
      req.off('end', onEnd)
      req.off('error', onError)
      req.off('aborted', onAborted)
      fn(value)
    }
    const onData = (chunk) => {
      size += chunk.length
      if (size > MAX_JSON_BYTES) {
        // Keep draining instead of destroying the socket so the 413 response
        // can still be delivered, but stop retaining attacker-controlled bytes.
        chunks.length = 0
        finish(reject, new HttpError(413, '请求体过大（上限 64 KiB）'))
        if (typeof req.resume === 'function') req.resume()
        return
      }
      chunks.push(chunk)
    }
    const onEnd = () => finish(resolve, Buffer.concat(chunks))
    const onError = () => finish(reject, new HttpError(400, '请求体读取失败'))
    const onAborted = () => finish(reject, new HttpError(400, '请求被中断'))
    req.on('data', onData)
    req.on('end', onEnd)
    req.on('error', onError)
    req.on('aborted', onAborted)
  })
}

async function readJsonBody(req) {
  const declared = Number(req.headers['content-length'])
  if (Number.isFinite(declared) && declared > MAX_JSON_BYTES) {
    if (typeof req.resume === 'function') req.resume()
    throw new HttpError(413, '请求体过大（上限 64 KiB）')
  }
  const raw = await readRawBody(req)
  if (raw.length === 0) throw new HttpError(400, '请求体不能为空')
  let parsed
  try {
    parsed = JSON.parse(raw.toString('utf8'))
  } catch {
    throw new HttpError(400, '请求体不是合法 JSON')
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, '请求体必须是 JSON 对象')
  }
  return parsed
}

async function readJsonFile(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch {
    return null
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function safeRelative(root, relative) {
  if (typeof relative !== 'string' || relative.length === 0) return null
  const normalized = path.normalize(relative)
  if (path.isAbsolute(normalized)) return null
  if (normalized === '..' || normalized.startsWith(`..${path.sep}`)) return null
  const absolute = path.resolve(root, normalized)
  if (!absolute.startsWith(`${path.resolve(root)}${path.sep}`)) return null
  return absolute
}

function imageTypeOf(file) {
  const extension = path.extname(file).slice(1).toLowerCase()
  return IMAGE_TYPES.get(extension)
}

/**
 * Pick the best preview declared by a skin. Prefers an explicit dark preview,
 * then any supported image. Anything with an unsupported extension is skipped
 * so a garbage entry cannot shadow a valid one.
 */
function firstPreview(skin) {
  if (!isRecord(skin)) return null
  const preview = skin.preview
  if (typeof preview === 'string') return imageTypeOf(preview) === undefined ? null : preview
  if (!isRecord(preview)) return null
  const keys = ['dark', 'light', ...Object.keys(preview)]
  const seen = new Set()
  for (const key of keys) {
    if (seen.has(key)) continue
    seen.add(key)
    const value = preview[key]
    if (typeof value === 'string' && value.length > 0 && imageTypeOf(value) !== undefined) return value
  }
  return null
}

const PACKAGE_NAME = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/

function packageRootFor(nodeModules, packageName) {
  if (typeof packageName !== 'string' || packageName.length === 0 || packageName.length > 214) return null
  if (!PACKAGE_NAME.test(packageName)) return null
  const root = path.resolve(nodeModules, packageName)
  const base = path.resolve(nodeModules)
  return root.startsWith(`${base}${path.sep}`) ? root : null
}

async function packageDirectories(nodeModules) {
  let entries
  try {
    entries = await readdir(nodeModules, { withFileTypes: true })
  } catch {
    return []
  }
  const directories = []
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    if (entry.name.startsWith('@')) {
      let scoped = []
      try {
        scoped = await readdir(path.join(nodeModules, entry.name), { withFileTypes: true })
      } catch {
        continue
      }
      for (const child of scoped) {
        if (child.isDirectory() || child.isSymbolicLink()) {
          directories.push(path.join(nodeModules, entry.name, child.name))
        }
      }
      continue
    }
    if (entry.isDirectory() || entry.isSymbolicLink()) {
      directories.push(path.join(nodeModules, entry.name))
    }
  }
  return directories
}

/**
 * Read the skin metadata from node_modules. Only packages that actually carry
 * a skin.json are read further (their package.json); the result is cached for
 * two seconds so a settings page loading N previews does not rescan the whole
 * profile N+1 times.
 */
async function collectSkinEntries(nodeModules) {
  const cached = scanCache.get(nodeModules)
  if (cached !== undefined && cached.expires > Date.now()) return cached.entries
  const directories = await packageDirectories(nodeModules)
  const results = await Promise.all(
    directories.map(async (directory) => {
      try {
        const skin = await readJsonFile(path.join(directory, 'skin.json'))
        if (!isRecord(skin)) return null
        const pkg = await readJsonFile(path.join(directory, 'package.json'))
        if (!isRecord(pkg) || typeof pkg.name !== 'string' || pkg.name.length === 0) return null
        return { directory, pkg, skin }
      } catch {
        return null
      }
    }),
  )
  const entries = results.filter((entry) => entry !== null)
  scanCache.set(nodeModules, { expires: Date.now() + SCAN_TTL_MS, entries })
  return entries
}

function invalidateCaches(nodeModules) {
  scanCache.delete(nodeModules)
  const prefix = `${nodeModules}\0`
  for (const key of [...previewCache.keys()]) {
    if (key.startsWith(prefix)) previewCache.delete(key)
  }
}

async function scanSkins(pluginManager, nodeModules) {
  let bundles = []
  try {
    bundles = await pluginManager.listBundles()
  } catch (error) {
    console.error('[silver-wolf] bundle list failed', error)
    throw new HttpError(503, '插件管理器暂不可用，请稍后重试')
  }
  if (!Array.isArray(bundles)) bundles = []
  const bundleByName = new Map(bundles.map((bundle) => [bundle.name, bundle]))
  const entries = await collectSkinEntries(nodeModules)
  const skins = []
  const idCounts = new Map()

  for (const { directory, pkg, skin } of entries) {
    const previewRelative = firstPreview(skin)
    const previewPath = previewRelative === null ? null : safeRelative(directory, previewRelative)
    const validPreview = previewPath !== null && imageTypeOf(previewPath) !== undefined ? previewPath : null
    const tagline = typeof skin.tagline === 'string' && skin.tagline.length > 0 ? skin.tagline : null
    const description =
      typeof skin.description === 'string' && skin.description.length > 0
        ? skin.description
        : typeof pkg.description === 'string'
          ? pkg.description
          : ''

    const bundle = bundleByName.get(pkg.name)
    const bundleError = bundle !== undefined && isRecord(bundle.error) ? bundle.error : null
    const isNotBundle = bundleError !== null && bundleError.code === 'not-bundle'
    const skinName = (typeof skin.name === 'string' && skin.name.length > 0 ? skin.name : null) ?? pkg.name
    const id = typeof skin.id === 'string' && skin.id.length > 0 ? skin.id : pkg.name
    idCounts.set(id, (idCounts.get(id) || 0) + 1)
    skins.push({
      id,
      name: skinName,
      nameEn: typeof skin.nameEn === 'string' ? skin.nameEn : '',
      description: tagline ?? description,
      version: typeof pkg.version === 'string' ? pkg.version : '',
      package: pkg.name,
      preview: validPreview === null ? null : `${MANAGER_ROUTE}/preview?package=${encodeURIComponent(pkg.name)}`,
      previewPath: validPreview,
      manage: bundle !== undefined && !isNotBundle,
      enabled: bundle?.enabled === true,
      removable: bundle !== undefined && bundle.removable !== false,
      manager: pkg.name === MANAGER_PACKAGE,
      order: Number.isFinite(skin.order) ? skin.order : 999,
      error: bundleError !== null && typeof bundleError.code === 'string' ? bundleError.code : null,
    })
  }

  for (const skin of skins) {
    skin.idConflict = (idCounts.get(skin.id) || 0) > 1
  }

  skins.sort((left, right) => {
    if (left.manager !== right.manager) return left.manager ? -1 : 1
    if (left.order !== right.order) return left.order - right.order
    return left.name.localeCompare(right.name, 'zh-CN')
  })
  return skins
}

function publicSkin(skin) {
  const { previewPath, ...rest } = skin
  void previewPath
  return rest
}

/**
 * Resolve which appearance the profile is actually showing. Host bundle state
 * wins over the stored preference: an enabled third-party skin is visible no
 * matter what local cache says, and a stored preference for a disabled skin
 * falls back to the official look. With no preference at all the bundled
 * silver-wolf skin is the default.
 */
function computeActiveSkin(skins, storedActive) {
  const self = skins.find((skin) => skin.manager)
  const selfId = self ? self.id : SELF_SKIN_ID
  const enabledSkins = skins.filter((skin) => !skin.manager && skin.enabled === true)
  if (enabledSkins.length === 1) return enabledSkins[0].id
  if (enabledSkins.length > 1) {
    const preferred = enabledSkins.find((skin) => skin.id === storedActive)
    return (preferred ?? enabledSkins[0]).id
  }
  if (storedActive === null || storedActive === undefined || storedActive === '') return selfId
  if (storedActive === selfId) return selfId
  return OFFICIAL_ID
}

function stateFileFor(nodeModules) {
  return path.join(path.dirname(nodeModules), STATE_FILE_NAME)
}

async function readManagerState(nodeModules) {
  const cached = stateCache.get(nodeModules)
  // A failed write keeps the latest selection in memory for this process.
  if (cached !== undefined && cached.persisted === false) return { active: cached.active }
  try {
    const parsed = JSON.parse(await readFile(stateFileFor(nodeModules), 'utf8'))
    if (isRecord(parsed) && typeof parsed.active === 'string' && parsed.active.length > 0) {
      return { active: parsed.active }
    }
  } catch {
    /* first run: no state file yet */
  }
  // The file is the source of truth: if it disappears after a successful
  // write, fall back to the default instead of keeping a stale selection.
  return { active: null }
}

async function writeManagerState(nodeModules, active) {
  const file = stateFileFor(nodeModules)
  const temp = `${file}.${process.pid}.tmp`
  try {
    await writeFile(
      temp,
      JSON.stringify({ version: 1, active, updatedAt: new Date().toISOString() }, null, 2),
      'utf8',
    )
    await rename(temp, file)
    stateCache.set(nodeModules, { active, persisted: true })
    return true
  } catch (error) {
    console.error('[silver-wolf] manager state write failed', error)
    stateCache.set(nodeModules, { active, persisted: false })
    try {
      await unlink(temp)
    } catch {
      /* temp file never created */
    }
    return false
  }
}

async function listSkins(pluginManager, nodeModules) {
  const skins = await scanSkins(pluginManager, nodeModules)
  const state = await readManagerState(nodeModules)
  const active = computeActiveSkin(skins, state.active)
  return {
    managerPackage: MANAGER_PACKAGE,
    managerAvailable: true,
    active,
    skins: skins.map(publicSkin),
  }
}

function resolveTargetSkin(skins, body) {
  const selectorPackage = typeof body.package === 'string' && body.package.length > 0 ? body.package : null
  const selectorActive = typeof body.active === 'string' && body.active.length > 0 ? body.active : null
  if (selectorPackage === null && selectorActive === null) throw new HttpError(400, '缺少要切换的皮肤')
  if (selectorPackage === null && selectorActive === OFFICIAL_ID) return null
  let target
  if (selectorPackage !== null) {
    target = skins.find((skin) => skin.package === selectorPackage)
  } else {
    const matches = skins.filter((skin) => skin.id === selectorActive)
    if (matches.length > 1) throw new HttpError(409, '多个皮肤使用了同一个 id，请改用皮肤包名切换')
    target = matches[0]
  }
  if (target === undefined) throw new HttpError(404, '找不到这个皮肤')
  return target
}

async function activateSkin(pluginManager, nodeModules, body) {
  const skins = await scanSkins(pluginManager, nodeModules)
  const target = resolveTargetSkin(skins, body)
  if (target !== null && !target.manage) throw new HttpError(400, '这个皮肤不是可切换的 DSH 组合包')

  const desired = new Map()
  for (const skin of skins) {
    if (!skin.manage) continue
    desired.set(skin.package, skin.manager || (target !== null && skin.package === target.package))
  }
  // The skin package itself hosts this settings page. Never switch it off.
  desired.set(MANAGER_PACKAGE, true)

  const current = new Map()
  for (const skin of skins) {
    if (desired.has(skin.package) && skin.manage) current.set(skin.package, skin.enabled)
  }
  const changes = []
  for (const [packageName, enabled] of desired) {
    if (current.get(packageName) !== enabled) changes.push({ package: packageName, enabled })
  }
  // Enable the incoming skin before disabling the outgoing one so a failure
  // can never leave the profile with no skin at all.
  changes.sort((left, right) => Number(right.enabled) - Number(left.enabled))

  const applied = []
  let restartRequired = false
  let restartReason = null
  try {
    for (const change of changes) {
      const result = await pluginManager.setBundleEnabled(change.package, change.enabled)
      assertManagerResult(result)
      applied.push(change)
      const application = resultApplication(result)
      if (application === 'restart-required' || application === 'overridden') restartRequired = true
      restartReason = resultRestartReason(result) ?? restartReason
    }
  } catch (error) {
    for (const change of applied.reverse()) {
      try {
        const original = current.has(change.package)
          ? current.get(change.package)
          : change.package === MANAGER_PACKAGE
        await pluginManager.setBundleEnabled(change.package, original === true)
      } catch (rollbackError) {
        console.error('[silver-wolf] activate rollback failed', change.package, rollbackError)
      }
    }
    invalidateCaches(nodeModules)
    throw managerFailure(error)
  }

  invalidateCaches(nodeModules)
  const activeId = target === null ? OFFICIAL_ID : target.id
  const persisted = await writeManagerState(nodeModules, activeId)
  return {
    active: activeId,
    changed: applied.map((change) => ({ package: change.package, enabled: change.enabled })),
    restartRequired,
    restartReason,
    persisted,
  }
}

async function importSkin(pluginManager, nodeModules, directory) {
  if (typeof directory !== 'string' || directory.trim().length === 0) throw new HttpError(400, '没有选择目录')
  const raw = directory.trim()
  if (!path.isAbsolute(raw)) throw new HttpError(400, '皮肤目录必须是绝对路径')
  let resolved
  try {
    resolved = await realpath(raw)
    const info = await stat(resolved)
    if (!info.isDirectory()) throw new Error('not a directory')
  } catch {
    throw new HttpError(400, '皮肤目录不存在或无法读取')
  }
  const pkg = await readJsonFile(path.join(resolved, 'package.json'))
  if (!isRecord(pkg) || typeof pkg.name !== 'string' || pkg.name.length === 0) {
    throw new HttpError(400, '这个目录不是 DSH 皮肤包（缺少合法的 package.json）')
  }
  if (!PACKAGE_NAME.test(pkg.name) || pkg.name.length > 214) {
    throw new HttpError(400, 'package.json 的 name 不是合法的包名')
  }
  const skin = await readJsonFile(path.join(resolved, 'skin.json'))
  if (!isRecord(skin)) throw new HttpError(400, '这个目录不是 DSH 皮肤包（缺少合法的 skin.json）')
  const patch = pkg.dsh?.bundle?.patch
  if (typeof patch !== 'string' || patch.length === 0) {
    throw new HttpError(400, '这个包没有声明 dsh.bundle.patch，不能作为皮肤组合包导入')
  }
  const patchPath = safeRelative(resolved, patch)
  let patchOk = false
  if (patchPath !== null) {
    try {
      const patchInfo = await stat(patchPath)
      patchOk = patchInfo.isFile()
    } catch {
      patchOk = false
    }
  }
  if (!patchOk) throw new HttpError(400, '皮肤包声明的 dsh.bundle.patch 文件不存在')
  if (pkg.name === MANAGER_PACKAGE) {
    throw new HttpError(400, '不能通过皮肤管理器导入管理器所在的包')
  }

  // Import is intentionally not activation: install with enabled:false so the
  // new skin cannot paint over the current appearance before “使用” is pressed.
  let result
  try {
    result = await pluginManager.installBundle(resolved, { enabled: false })
    assertManagerResult(result)
  } catch (error) {
    throw managerFailure(error)
  }
  invalidateCaches(nodeModules)
  return {
    package: pkg.name,
    restartRequired: resultApplication(result) === 'restart-required' || resultApplication(result) === 'overridden',
    restartReason: resultRestartReason(result),
  }
}

async function uninstallSkin(pluginManager, nodeModules, body) {
  const skins = await scanSkins(pluginManager, nodeModules)
  const selectorPackage = typeof body.package === 'string' && body.package.length > 0 ? body.package : null
  const selectorId = typeof body.id === 'string' && body.id.length > 0 ? body.id : null
  if (selectorPackage === null && selectorId === null) throw new HttpError(400, '缺少要卸载的皮肤')
  let skin
  if (selectorPackage !== null) {
    skin = skins.find((item) => item.package === selectorPackage)
  } else {
    const matches = skins.filter((item) => item.id === selectorId)
    if (matches.length > 1) throw new HttpError(409, '多个皮肤使用了同一个 id，请改用皮肤包名卸载')
    skin = matches[0]
  }
  if (skin === undefined) throw new HttpError(404, '找不到这个皮肤')
  if (skin.manager || skin.package === MANAGER_PACKAGE) {
    throw new HttpError(400, '管理器所在皮肤不能在这里卸载')
  }
  if (!skin.manage) throw new HttpError(400, '这个皮肤不是可管理的 DSH 组合包')
  if (skin.removable === false) throw new HttpError(400, '这个皮肤包不允许卸载')

  const wasEnabled = skin.enabled
  let didDisable = false
  let removed
  try {
    // removeBundle rejects a bundle whose rows are live; disabling first makes
    // deletion safe even if the bundle was enabled but not selected.
    if (wasEnabled) {
      const disableResult = await pluginManager.setBundleEnabled(skin.package, false)
      assertManagerResult(disableResult)
      didDisable = true
    }
    removed = await pluginManager.removeBundle(skin.package)
    assertManagerResult(removed)
  } catch (error) {
    if (wasEnabled && didDisable) {
      try {
        await pluginManager.setBundleEnabled(skin.package, true)
      } catch (rollbackError) {
        console.error('[silver-wolf] uninstall rollback failed', skin.package, rollbackError)
      }
    }
    invalidateCaches(nodeModules)
    throw managerFailure(error)
  }
  invalidateCaches(nodeModules)
  const state = await readManagerState(nodeModules)
  const effectiveActive = computeActiveSkin(skins, state.active)
  if (
    state.active === skin.id ||
    state.active === skin.package ||
    effectiveActive === skin.id ||
    effectiveActive === skin.package
  ) {
    await writeManagerState(nodeModules, OFFICIAL_ID)
  }
  return {
    package: skin.package,
    restartRequired:
      resultApplication(removed) === 'restart-required' || resultApplication(removed) === 'overridden',
    restartReason: resultRestartReason(removed),
  }
}

async function previewPayload(nodeModules, packageName) {
  if (packageName === null || packageName.length === 0) throw new HttpError(400, '缺少 package')
  const key = `${nodeModules}\0${packageName}`
  const cached = previewCache.get(key)
  if (cached !== undefined && cached.expires > Date.now()) return cached
  const root = packageRootFor(nodeModules, packageName)
  if (root === null) throw new HttpError(404, '找不到这个皮肤预览')
  const skin = await readJsonFile(path.join(root, 'skin.json'))
  if (!isRecord(skin)) throw new HttpError(404, '找不到这个皮肤预览')
  const previewRelative = firstPreview(skin)
  const previewPath = previewRelative === null ? null : safeRelative(root, previewRelative)
  if (previewPath === null) throw new HttpError(404, '找不到这个皮肤预览')
  const contentType = imageTypeOf(previewPath)
  if (contentType === undefined) throw new HttpError(415, '预览图格式不支持')
  let realRoot
  let realFile
  try {
    realRoot = await realpath(root)
    realFile = await realpath(previewPath)
  } catch {
    throw new HttpError(404, '预览图读取失败')
  }
  if (realFile !== realRoot && !realFile.startsWith(`${realRoot}${path.sep}`)) {
    throw new HttpError(404, '预览图读取失败')
  }
  let info
  try {
    info = await stat(realFile)
  } catch {
    throw new HttpError(404, '预览图读取失败')
  }
  if (!info.isFile()) throw new HttpError(404, '预览图读取失败')
  if (info.size > MAX_PREVIEW_BYTES) throw new HttpError(413, '预览图过大')
  let bytes
  try {
    bytes = await readFile(realFile)
  } catch {
    throw new HttpError(404, '预览图读取失败')
  }
  const entry = {
    expires: Date.now() + PREVIEW_TTL_MS,
    bytes,
    contentType,
    etag: `"${createHash('sha256').update(bytes).digest('hex').slice(0, 24)}"`,
  }
  previewCache.set(key, entry)
  return entry
}

function ifNoneMatch(req, etag) {
  const header = req.headers['if-none-match']
  return (
    typeof header === 'string' &&
    header
      .split(',')
      .some((value) => value.trim().replace(/^W\//, '') === etag || value.trim() === '*')
  )
}

function installAssetRoute(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    const server = webCtx.get('webServer')
    webCtx.effect(
      () =>
        server.register({
          kind: 'prefix',
          path: ASSET_ROUTE,
          handler: async (req, res) => {
            try {
              if (req.method !== 'GET' && req.method !== 'HEAD') {
                sendMethodNotAllowed(res, 'GET, HEAD')
                return
              }

              const url = new URL(req.url ?? '/', 'http://localhost')
              const pathname = url.pathname
              if (!pathname.startsWith(`${ASSET_ROUTE}/`)) {
                send(res, 404)
                return
              }

              let file
              try {
                file = decodeURIComponent(pathname.slice(ASSET_ROUTE.length + 1))
              } catch {
                send(res, 400)
                return
              }
              const type = ASSETS.get(file)
              if (type === undefined) {
                send(res, 404)
                return
              }

              let bytes = assetBytes.get(file)
              if (bytes === undefined) {
                try {
                  bytes = await readFile(new URL(file, ASSET_ROOT))
                } catch (error) {
                  if (error?.code !== 'ENOENT') {
                    console.error('[silver-wolf] asset read failed', file, error)
                  }
                  send(res, 404)
                  return
                }
                assetBytes.set(file, bytes)
              }

              const etag = digestOf(file, bytes)
              // Versioned URLs (…?v=2.1.0) are immutable; the unversioned
              // badge referenced from skin.css revalidates via ETag.
              const versioned = url.searchParams.has('v')
              const cacheControl = versioned
                ? 'public, max-age=31536000, immutable'
                : type.startsWith('text/css')
                  ? 'no-cache'
                  : 'no-cache'
              const headers = {
                'Content-Type': type,
                'Cache-Control': cacheControl,
                'X-Content-Type-Options': 'nosniff',
                ETag: etag,
              }

              if (ifNoneMatch(req, etag)) {
                send(res, 304, headers)
                return
              }

              send(
                res,
                200,
                {
                  ...headers,
                  'Content-Length': bytes.length,
                },
                req.method === 'HEAD' ? undefined : bytes,
              )
            } catch (error) {
              console.error('[silver-wolf] asset request failed', error)
              if (!res.headersSent) send(res, 500)
              else if (!res.writableEnded) res.destroy()
            }
          },
        }),
      'ui-skin-silver-wolf: packaged stylesheet and artwork',
    )
  })
}

function installManagerRoute(ctx) {
  ctx.inject(['webServer', 'pluginManager'], (managerCtx) => {
    const server = managerCtx.get('webServer')
    const pluginManager = managerCtx.get('pluginManager')
    const nodeModules = nodeModulesFor(managerCtx.get('profileContext'))

    const GET_ROUTES = new Set([`${MANAGER_ROUTE}/list`, `${MANAGER_ROUTE}/preview`])
    const POST_ROUTES = new Set([
      `${MANAGER_ROUTE}/activate`,
      `${MANAGER_ROUTE}/import`,
      `${MANAGER_ROUTE}/uninstall`,
    ])

    managerCtx.effect(
      () =>
        server.register({
          kind: 'prefix',
          path: MANAGER_ROUTE,
          handler: async (req, res, peer) => {
            try {
              if (peer === null || typeof peer !== 'object' || peer.principal?.kind !== 'owner') {
                sendError(res, 403, '仅限本机所有者访问')
                return
              }
              const url = new URL(req.url ?? '/', 'http://localhost')
              const pathname = url.pathname

              if (pathname === MANAGER_ROUTE || pathname === `${MANAGER_ROUTE}/`) {
                sendError(res, 404, '未知的皮肤管理接口')
                return
              }

              if (req.method === 'GET' || req.method === 'HEAD') {
                if (!GET_ROUTES.has(pathname)) {
                  if (POST_ROUTES.has(pathname)) {
                    sendMethodNotAllowed(res, 'POST')
                    return
                  }
                  sendError(res, 404, '未知的皮肤管理接口')
                  return
                }
                if (!sameOrigin(req)) {
                  sendError(res, 403, '只允许本机同源请求')
                  return
                }
                if (pathname === `${MANAGER_ROUTE}/list`) {
                  sendJson(res, 200, await listSkins(pluginManager, nodeModules))
                  return
                }
                const payload = await previewPayload(nodeModules, url.searchParams.get('package'))
                const headers = {
                  'Content-Type': payload.contentType,
                  'Content-Length': payload.bytes.length,
                  'Cache-Control': 'private, max-age=60',
                  'X-Content-Type-Options': 'nosniff',
                  ETag: payload.etag,
                }
                if (payload.contentType.includes('svg')) {
                  headers['Content-Security-Policy'] = "default-src 'none'; sandbox"
                }
                if (ifNoneMatch(req, payload.etag)) {
                  send(res, 304, headers)
                  return
                }
                send(res, 200, headers, req.method === 'HEAD' ? undefined : payload.bytes)
                return
              }

              if (req.method !== 'POST') {
                sendMethodNotAllowed(res, 'GET, HEAD, POST')
                return
              }
              if (!POST_ROUTES.has(pathname)) {
                if (GET_ROUTES.has(pathname)) {
                  sendMethodNotAllowed(res, 'GET, HEAD')
                  return
                }
                sendError(res, 404, '未知的皮肤管理接口')
                return
              }
              if (!sameOrigin(req)) {
                sendError(res, 403, '只允许本机同源请求')
                return
              }

              const body = await readJsonBody(req)
              if (pathname === `${MANAGER_ROUTE}/activate`) {
                const result = await withManagerLock(() => activateSkin(pluginManager, nodeModules, body))
                sendJson(res, 200, result)
                return
              }
              if (pathname === `${MANAGER_ROUTE}/import`) {
                const result = await withManagerLock(() => importSkin(pluginManager, nodeModules, body.path))
                sendJson(res, 200, result)
                return
              }
              if (pathname === `${MANAGER_ROUTE}/uninstall`) {
                const result = await withManagerLock(() => uninstallSkin(pluginManager, nodeModules, body))
                sendJson(res, 200, result)
                return
              }
              sendError(res, 404, '未知的皮肤管理接口')
            } catch (error) {
              const failure = managerFailure(error)
              if (failure.status >= 500) console.error('[silver-wolf] manager request failed', error)
              if (!res.headersSent) sendError(res, failure.status, failure.message)
              else if (!res.writableEnded) res.destroy()
            }
          },
        }),
      'ui-skin-silver-wolf: bundled multi-skin manager API',
    )
  })
}

/**
 * Serve the skin assets and the manager API from the same origin as the GUI.
 * Both routes exist only while this plugin row is active.
 */
function apply(ctx) {
  installAssetRoute(ctx)
  installManagerRoute(ctx)
}

export { apply }
