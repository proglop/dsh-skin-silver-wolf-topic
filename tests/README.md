# dsh-skin-silver-wolf-topic 测试基线（v2.1.1）

本地可运行的自动化回归基线，只依赖 Node 内置模块（`node:test`、`node:assert`、`node:fs`、`node:vm`、`node:child_process`），**不需要联网安装任何包**。
测试通过 `tests/plugin-entry.mjs` 导入待测的 `lib/index.js`（自动识别“仓库根目录即包目录”和“包目录在 `dsh-skin-silver-wolf-topic/` 子目录”两种布局），不读取、不写入已安装副本和真实 profile。

## 如何运行

环境：Node v24.16.0（本机 `node -v`）。在含 `tests/` 的目录下（仓库根目录，或作者工作区的 `silver-wolf-topic/`）：

```sh
# 全量（推荐；flash-sh / bash 会展开 glob）
node --test tests/*.test.mjs

# 等价写法（由 Node 自己展开 glob）
node --test "tests/*.test.mjs"

# 只跑某一类
node --test tests/host.test.mjs
node --test tests/static.test.mjs
```

> 注意：Node 24 会把 `node --test tests/` 的位置参数当 glob 解析，目录本身被当成测试文件而报 `MODULE_NOT_FOUND`，所以用上面的 glob 形式。
> 运行中出现的 `[silver-wolf] manager request failed ...`、`bundle list failed` 是插件在 5xx 路径上自己打的 `console.error`，属于预期日志，不是测试失败。

当前结果（Node v24.16.0）：**104 tests / 104 pass / 0 fail / 0 todo / 0 skip**，约 8s（大部分耗时来自每个写操作用例创建独立 tmp profile）。

## 文件清单

| 文件 | 作用 |
|---|---|
| `helpers.mjs` | 假 `ctx`（`inject/effect/get`）、假 `webServer.register`、假 `pluginManager`（状态化：成功切换后同步更新假 bundle 列表）、假 `req/res`；在 `os.tmpdir()` 下按需构造临时 profile（`node_modules` 假皮肤包 + `imports/` 导入目录 + 可选 `silver-wolf-manager-state.json`），`cleanup()` 清理 |
| `plugin-entry.mjs` | 布局无关入口：按 `PLUGIN_DIR` 动态 import 待测 `lib/index.js` |
| `host.test.mjs` | 85 个用例，通过 `plugin-entry.mjs` 导入 `apply`，驱动 Host 路由 |
| `static.test.mjs` | 18 个用例，静态校验版本/清单/资源白名单/CSS/客户端契约 |
| `README.md` | 本文件 |

## 2.1.0 契约对齐（harness 侧改动）

- **owner peer**：管理 API handler 现在接收第三个参数 `peer` 并校验 `peer.principal.kind === 'owner'`。`createHarness().request()` 默认传 `{ principal: { kind: 'owner' } }`；用例可传 `peer: null | 'owner' | {principal:{kind:'guest'}} …` 验证 403「仅限本机所有者访问」。资产路由不校验 peer。
- **请求体读取**：插件改用 `req.on/off('data'|'end'|'error'|'aborted')` + `req.resume()`。假 `req` 是 `EventEmitter`，在微任务里按 `data…/end` 发块，同时保留 `[Symbol.asyncIterator]` 兜底；支持 `fail: 'error' | 'aborted'` 与 `content-length` 头。
- **`res`**：补 `writableEnded` 与 `destroy()`（插件在响应已发出后出错时会调用）。
- **状态文件**：`<profileDir>/silver-wolf-manager-state.json`（`{version:1, active, updatedAt}`）。写操作（activate/uninstall）用例一律用 `fresh(t)` 新建独立 tmp profile，避免 `scanCache`（2s TTL）、`previewCache`（3s TTL）、`stateCache`（进程内直到下次写入）在用例间串味；只读用例共享一个模块级只读 fixture。
- **状态化假 pluginManager**：`setBundleEnabled` / `removeBundle` 成功（`applied` / `restart-required` / `overridden` / `{}` / 无 `application` 键）后同步更新假 bundle 列表，使并发串行化用例与回滚用例贴近真实行为；错误/`undefined`/未知 `application` 不更新。

## host.test.mjs 覆盖范围（85）

**路由注册与生命周期**（4）
- `apply(ctx)` 依次 `inject(['webServer'])`、`inject(['webServer','pluginManager'])`，注册两个 `kind:'prefix'` 路由，effect label 正确；disposer 注销路由；缺 `webServer` 不注册不抛错；缺 `pluginManager` 只注册资产路由。

**资产路由**（12）
- 6 个白名单文件（含 `assets/silver-wolf-chat.webp`）未带 `v` 时 GET 200：`Cache-Control: no-cache`、Content-Type、`nosniff`、ETag（sha256 前 24 位）、Content-Length、字节一致。
- 任意 `?v=`（`?v=2.1.0`、`?v=`、`?v=abc`、多参数）→ `public, max-age=31536000, immutable`；带/不带 `v` ETag 与字节相同。
- HEAD 200 无 body 但有 Content-Length 与缓存策略；`If-None-Match` 精确/弱 `W/`/列表/`*` → 304 且保留缓存策略、无 Content-Length；不匹配 200；HEAD + 匹配 ETag → 304。
- POST/PUT/DELETE/PATCH → 405 JSON `{error:'不支持的请求方法'}` + `Allow: GET, HEAD`。
- 未知/未白名单文件（含仍留在磁盘但已不公开的 `assets/silver-wolf-chat.png`、`package.json`、`assets/original/*`）→ 空 404；无尾斜杠 → 404。
- 路径穿越（`..`、`%2e%2e`、`%2e%2e%2f`、`..%5c`、多级）→ 404；畸形百分号编码（`%E0%A4%A`、`%`、`skin%ZZ.css`）→ 空 400；资产路由无 peer/Origin 校验。

**管理 API：peer 与 Origin 门禁**（7）
- 非 owner peer（`null`/字符串/`{}`/`guest`/`admin`）对 list/preview/activate/import/uninstall/未知路径/裸前缀/跨源 全部 403「仅限本机所有者访问」，且零管理器调用（peer 检查最先执行）。
- 同源 Origin 与缺 Origin 放行；跨源 Origin 对已知端点 403「只允许本机同源请求」且零调用。
- Origin 边界：`null`、端口不符、`localhost` vs `127.0.0.1`、畸形、空串、`https://host`（http socket）、`wss://host` → 403。
- 协议与 socket 比较：`https://host` + `encrypted:true` → 200；`http://host` + `encrypted:true` → 403；有 Origin 但 Host 头为空 → 403。
- 现状快照：未知路径/错误方法先于 Origin 检查（未知 GET 404、POST list 405）。

**管理 API：list 与 active 计算**（9）
- 响应 `{managerPackage, managerAvailable:true, active, skins}`；20 条 skins 每条 14 个字段（`id/name/nameEn/description/version/package/preview/manage/enabled/removable/manager/order/error/idConflict`），不含 `previewPath`；manager 置顶；order 5/10/30/31/40/41 升序；其余 order 999 按 `localeCompare('zh-CN')`；manager 的 version 2.1.0、description 取 pkg.description、alpha 取 tagline；跳过无 skin.json/坏 JSON/数组 skin.json/`.hidden`；`preview` 逃逸出包或仅不支持扩展名 → `null`；无 id 回退包名。
- 重复 id（dup-a/dup-b）两者 `idConflict:true`；`error` 透传 bundle.error.code（`incompatible-version` → manage true；`not-bundle` → manage false）；非管理器未受管皮肤 `removable:false`；不可移除 bundle `removable:false`。
- `listBundles()` 抛错 → **503** `{error:'插件管理器暂不可用，请稍后重试'}`（preview 不依赖 bundle，仍 200）；`listBundles()` 返回非数组按空处理（200，全部 manage/enabled/removable false，active=silver-wolf）。
- active：无 enabled 非管理器皮肤且无状态 → manager skin id；状态 `official` 或失效 id → `official`；状态 `silver-wolf` → `silver-wolf`；恰好一个 enabled 非管理器皮肤优先于存储值；多个 enabled 时优先匹配存储 id，否则排序后第一个；manager skin.json id 改名时 selfId 跟随，manager 包缺失时回退 `silver-wolf`。

**管理 API：preview**（7）
- 200：字节一致、`Cache-Control: private, max-age=60`、`nosniff`、ETag、Content-Length，raster 无 CSP。
- HEAD 200 无 body 有 Content-Length/ETag；`If-None-Match` 精确/弱/列表/`*` → 304 且保留缓存头，不匹配 200。
- 选择策略：优先 `dark`；`dark` 扩展名不支持时跳过并落到 `light`；仅 `light.webp` 可用 → `image/webp`；字符串形式 preview（svg）→ `image/svg+xml` 且带 `Content-Security-Policy: default-src 'none'; sandbox`。
- 大小边界：恰好 8 MiB → 200；8 MiB + 1 → 413「预览图过大」。
- 错误：缺/空 `package` → 400；未知包、`favicon`、无预览、仅不支持扩展名、预览逃逸 → 404「找不到这个皮肤预览」；声明文件缺失 → 404「预览图读取失败」；非法包名（`../`、多级路径、`@scope`、超长）→ 404。
- 用 junction 让 `preview/` 指向包外目录 → realpath 逃逸 → 404「预览图读取失败」（建不了 junction 则 skip）。

**管理 API：activate**（17）
- `{active:'alpha'}`：先启用目标再禁用其他受管皮肤（`alpha true` → `nonremovable false`），已满足的不重复调用；返回 `{active, changed, restartRequired, restartReason, persisted:true}`；状态文件 `{version:1, active:'alpha', updatedAt:ISO}`。
- 只给 `{package}` 也能定位并返回皮肤 id；`official` 关闭全部受管非管理器皮肤并持久化 `official`；`{active:'silver-wolf'}` 与 `{package: 管理器包}` 都保持 manager 启用并持久化 `silver-wolf`；`{active:'official', package:'dsh-skin-alpha'}` package 优先。
- 重复 id：`{active:'dup'}` → 409「多个皮肤使用了同一个 id，请改用皮肤包名切换」且零调用；`{package:'dsh-skin-dup-b'}` / `{package:'dsh-skin-dup-a'}` 精确启用对应包并返回 id `dup`。
- 幂等（目标已启用且其余全关）→ `changed: []`、零调用、仍持久化；未知 id/package → 404；非受管目标（nobundle / not-bundle / escape）→ 400；缺/空/非字符串选择器 → 400，均零调用且不写状态文件；`{package: 不存在, active:'official'}` → 404（package 优先于 official）。
- 结果校验：`applied`、`restart-required`（带 `restartReason`）、`overridden`（restartRequired true）、Remote 包装 `{value:{…}}`、`{}`（无 application 键）成功；`undefined`/`null` → 502「皮肤管理操作没有返回结果」；未知字符串 application → 409「皮肤管理操作失败」；`cancelled` → 409「操作已取消」；`{application:123}` → 502「皮肤管理操作返回了未知状态」。
- 错误码表：`stop-profile`/`not-bundle`/`already-installed`/`not-removable`/`management-required`/`bundle-in-use`/`invalid-spec`/`unsupported-platform`/`incompatible-version` → 409 对应中文；`incompatible-version` + `incompatible` 数组 → 409 列出最多 3 个名字；未知 code → 409「皮肤管理操作失败：code」；`operation-error` → 500（diagnostic 去 ANSI、截断 600 字 + `…`，无 diagnostic 回退「皮肤管理操作失败」）；仅 `message` → 500；code 优先于 message；Remote 包装错误解包；失败时中止后续变更。
- 回滚：第二步失败 → 逆序回滚已应用项（`alpha false`），不写状态文件；第一步失败 → 无回滚调用；回滚本身抛错被吞掉、仍返回原错误。
- 状态文件不可写（路径是目录）→ 200 且 `persisted:false`；两个并发 activate 被 `withManagerLock` 串行化（变更序列为第一请求块 + 第二请求块，最终状态为第二请求）；activate 期间 `listBundles()` 抛错 → 503 且不写状态。

**管理 API：import**（6）
- 合法绝对目录：`installBundle(realpath(dir), {enabled:false})` 恰好一次，返回 `{package, restartRequired, restartReason}`；`restart-required`/`overridden`/Remote 包装透传。
- `installBundle` 结果映射：`already-installed`/`stop-profile` → 409 中文；`operation-error` + diagnostic → 500 diagnostic；`operation-error` 无 diagnostic → 500「皮肤管理操作失败」；未知 code → 409；`failed` → 409「皮肤管理操作失败」；`cancelled` → 409「操作已取消」；`undefined` → 502；未知 application → 409。
- 路径校验 400：缺/空/空白/非字符串 →「没有选择目录」；相对路径（`relative/skin`、`./skin`、`..\skin`）→「皮肤目录必须是绝对路径」；不存在路径、文件而非目录 →「皮肤目录不存在或无法读取」。
- 目录校验 400：缺/坏 `package.json` →「缺少合法的 package.json」；非法包名（`Bad Name!`）→「package.json 的 name 不是合法的包名」；缺/数组 `skin.json` →「缺少合法的 skin.json」；`patch` 缺失或非字符串 →「没有声明 dsh.bundle.patch…」；patch 文件不存在 / 指向包外 / 指向目录 →「dsh.bundle.patch 文件不存在」；管理器包 →「不能通过皮肤管理器导入管理器所在的包」。以上均零管理器调用。
- junction 指向合法目录 → 以 realpath 传给 `installBundle`（建不了 junction 则 skip）。

**管理 API：uninstall**（12）
- `{id:'beta'}` 禁用状态只调 `removeBundle`；`{package}` 单独可用且优先于 `id`；启用状态先 `setBundleEnabled(pkg,false)` 再 `removeBundle`；返回 `{package, restartRequired, restartReason}`。
- 重复 id：`{id:'dup'}` → 409「多个皮肤使用了同一个 id，请改用皮肤包名卸载」；`{package:'dsh-skin-dup-b'}` 精确删除。
- 受保护/未知/缺字段：管理器 id 或包名、nobundle、not-bundle、nonremovable → 400 对应中文；缺/空/非字符串 id 或 package → 400；包名当 id / 未知 id / 未知 package → 404；均零调用。
- 回滚：`removeBundle` 失败 → 重新 `setBundleEnabled(pkg,true)` 并返回映射错误；禁用失败 → 直接恢复 enabled=true 且不调 `removeBundle`；回滚抛错被吞；`removeBundle` 返回 `undefined` → 502 且回滚；`restart-required`/`overridden`/Remote 包装透传。
- 状态清理：成功后若状态 active 等于该皮肤 id 或包名 → 写 `official`；指向其他皮肤时保持不变。

**管理 API：请求体校验与路由**（11）
- 空 body / 非法 JSON / `null` / 数组 / 字符串 / 数字 / 布尔 → 400（「请求体不能为空」/「请求体不是合法 JSON」/「请求体必须是 JSON 对象」）。
- `Content-Length` 声明 > 64 KiB → 直接 413 并 `req.resume()`；实际 body > 64 KiB（诚实或撒谎的 Content-Length）→ 413 并 resume；恰好 64 KiB 可通过（随后因选择器为空 400）。
- 请求流 `error` → 400「请求体读取失败」；`aborted` → 400「请求被中断」。
- 现状快照：Content-Type 不强制（`text/plain` 的 JSON 仍被解析）。
- GET/HEAD 访问 POST 端点 → 405 + `Allow: POST`；POST 访问 list/preview → 405 + `Allow: GET, HEAD`；其他方法（PUT/DELETE/PATCH/OPTIONS）→ 405 + `Allow: GET, HEAD, POST`；均为 JSON `{error:'不支持的请求方法'}`。
- 未知路径、裸 `/api/skin-manager` 或 `/api/skin-manager/`（任意方法）、端点尾斜杠 `/list/`、`/activate/` → 404「未知的皮肤管理接口」；HEAD `/list` 按 GET 处理返回 200 JSON 头。
- 子进程清空 `DSH_PROFILE_DIR` 验证回退：`nodeModulesFor` 现在对非 `node_modules` 父目录追加 `/node_modules`，工作副本布局下探测 `<workspace>/node_modules`（不存在）→ 空 skins 列表（200），不再误列管理器自身（v2.0.3 的 B4 已修复）。
- 状态文件名与位置断言：`<profileDir>/silver-wolf-manager-state.json`。

## static.test.mjs 覆盖范围（18：16 通过 + 2 todo）

- `package.json.version` = `client.js VERSION` = `skin.css` 头 `(v2.1.1)` = `2.1.1`。
- `skin.json.dshCompatibility` = `0.4.0rc1` ↔ `0.4.0-rc.1` = CSS 头 `Verified against DSH Desktop 0.4.0-rc.1` = `engines.dsh`（`^0.4.0-rc.1` 去掉前缀）；`package.json` 声明了 `engines.dsh`。
- `skin.json` 的 `id/bodyAttr/package/wiring.id/preview/assets` 与 client 常量（`SKIN_ID`、`ATTR`）、`package.json`、`cordis.patch.yml` 一致；`skin.json` 引用文件、`screenshots.json` 条目在工作副本磁盘上存在。
- `package.json` 的 `main/icon/exports/files/dsh.bundle.patch` 指向真实文件；`dsh.client` 字段不变。
- Host `ASSETS` 白名单（正则静态解析，6 条）文件都存在、MIME 与扩展名匹配（含 `webp → image/webp`）、且被 `package.json.files` 覆盖。
- client 引用的资源（`skin.css`、`assets/silver-wolf-chat.webp`、`assets/hack/child_window_logo.png`、`assets/hack/main_window_logo.svg`）都在白名单；client 不再引用旧 `silver-wolf-chat.png` 且该旧文件不在白名单；`assets/original/*` 私有原件不在白名单；Host 路由常量与 client 拼出的 URL 一致。
- `lib/client.js` 用 `vm.Script` 验证可作为经典脚本解析，保留 `window.__ModuleLoader__.load` 外壳与 `exports.inject/apply`；Host 导出 `apply`。
- 管理端点与请求体字段两侧对齐：`{active: id}` + 可选 `package`、`{active: OFFICIAL_ID}`、`{path: directory}`、`{id: skin.id, package: skin.package}`；Host 侧读取 `body.package/active/path/id`。
- client 含 settings key `accent/motion/hackEnabled/wallpaperEnabled/wallpaperOpacity/wallpaperPosition` 与 `data-sw-accent`/`data-sw-motion`；`settings.section` 的 `id=skins`、`order=20`；骇入窗口上限 1–40 默认 18；死常量 `HACK_MAX_WINDOWS` 已移除；README 仍含 `id=skins`/`order=20`/`1–40，默认 18`。
- `skin.css`：无 `_primary_`/`_outline_` 旧后缀选择器；存在 `[class*="…_primary"]`/`[class*="_outline"]` 新选择器；无 `j_8BDW_`/`wcInkW`/`NYOO6G_` 死哈希；所有 `:focus-visible` 块不含 `--sw-pink`，outline 为 `--sw-blue-500`/`Highlight`/`none`；`--dsw-alias-bg-overlay` 只定义 1 次；无 `scrollbar-color:` 声明（注释里提到该词不算）；有 `::-webkit-scrollbar` 样式与 `data-sw-accent`/`data-sw-motion`。
- `skin.css` 的 `url(...)` 仅 `./assets/silver-wolf-badge.png` 且存在；无 `@import`、无 `http(s)://`、无 `data:`。
- bundle patch 只插入一行、无 `dependencies`、不依赖旧 `dsh-skin-manager`。

## 待同步项（2 个 todo，不算失败）

| todo | 现状 | 建议 |
|---|---|---|
| TODO(docs) | `README.md` / `INSTALL.md` / `CHANGELOG.md` 仍写 2.0.3 与 `0.3.0-rc.4`（0 处提到 2.1.0 / 0.4.0），而 `package.json`=2.1.0、`client VERSION`=2.1.0、`skin.json.dshCompatibility`=`0.4.0rc1`、CSS 头=0.4.0-rc.1 | 文档同步到 2.1.0 / 0.4.0-rc.1 后去掉 `static.test.mjs` 里的 `todo` 选项 |
| TODO(pack) | `screenshots.json` 仍列 `preview/dark.png`、`preview/hack-windows.png`，但 `package.json.files` 只打包 `preview/dark.webp`、`preview/hack-windows.webp`（png 仅留在工作副本磁盘上）→ 发布 tarball 中 screenshots 会指向缺失文件 | 把 `screenshots.json` 改成 `.webp`（或把 png 加回 `files`），然后去掉 todo |

> 说明：`static.test.mjs` 中 `pkg.version === '2.1.0'` 与 `compat === '0.4.0rc1'` 是版本基线字面量，下次升版时同步更新这两个断言（其余断言均从清单/文件推导）。

## 实现观察（非失败，仅供后续参考）

- `lib/index.js` 的 `sendError(res, status, message, extraHeaders = {})` 从未使用 `extraHeaders`（死参数）。
- preview 的 415 分支（`预览图格式不支持`）不可达：`firstPreview()` 已过滤掉不支持的扩展名，只声明不支持扩展名的皮肤会得到 404「找不到这个皮肤预览」（用例 `dsh-skin-weirdprev` 锁定该现状）。
- `listSkins` 的 `managerAvailable` 恒为 `true`，即使管理器包不在 `node_modules`（用例已覆盖 manager 缺失场景）。
- `scanCache`（2s）、`previewCache`（3s）、`stateCache`（进程内直到下次写入）是模块级缓存；测试用独立 tmp profile 隔离，未对 TTL 到期行为做时间相关断言。

## Mock 假设（测试有效性边界）

- `ctx.inject(deps, cb)`：仅当 `deps` 都在 `services` 里时同步调用 `cb`；`ctx.effect(fn, label)` 立即执行 `fn()` 并记录返回的 disposer（不模拟 Cordis fiber/作用域重载）。
- `webServer.register({kind:'prefix', path, handler})`：保存 handler 并返回注销函数；`request()` 按最长前缀匹配（`url === prefix || url.startsWith(prefix + '/') || url.startsWith(prefix + '?')`），裸路径穿越串也能命中路由（URL 规范化由插件自己的 `new URL()` 完成）。handler 以 `(req, res, peer)` 调用，默认 owner peer。
- `req`：`EventEmitter` + `method/url/headers/socket{encrypted}` + `resume()` + async iterator；body 作为单个 Buffer 在微任务中经 `data`/`end` 发出，不模拟慢速/分块流、背压与真实连接中断；`fail` 可注入 `error`/`aborted` 事件。
- `res`：`writeHead/end/headersSent/writableEnded/destroy` 最小实现，`body` 为插件传入的 string/Buffer/undefined；不模拟真实 socket 对 HEAD 自动去 body（HEAD 无 body 由插件显式传 `undefined` 保证；HEAD `/list` 会调用 `sendJson`，假 `res` 会记录到 JSON 字符串，真实 HTTP 栈不会发送 body）。
- `pluginManager`：`listBundles()` 返回 `{name, enabled, removable, error?}[]`；`setBundleEnabled/installBundle/removeBundle` 返回 DSH `ChangeResult` 形状 `{application:'applied'|'restart-required'|'failed'|'cancelled'|'overridden', restartReason?}`、`{error:{code,message?,diagnostic?,incompatible?}}` 或 Remote 包装 `{value:{…}}`；成功时同步更新假 bundle 列表；不执行真实 pnpm/HMR。
- `profileContext`：`{dir: <tmp profile>}`；夹具目录在 `os.tmpdir()/sw-topic-profile-*`，`cleanup()` 删除。本机 shell 的 `DSH_PROFILE_DIR` 指向真实 desktop profile，模块加载时会读到它，所以每个用例都显式传 `profileDir`；仅回退用例在子进程里清空该变量。
- 包内真实文件（`skin.css`、`assets/*`、`lib/index.js`、清单）只读访问，用于比对字节、ETag 与静态契约。

## 无法覆盖的部分

- **client.js 运行时**：没有执行 `apply(ctx)`（React 组件、设置页 `settings.section` 注册、`fetch('api/skin-manager/*')`、`localStorage`、`MutationObserver` 注入、壁纸/头像框/闪烁/骇入窗口三态小窗、`data-sw-accent/motion` 的实际视觉）。原因：离线环境没有 jsdom/happy-dom/linkedom，client.js 是 `window.__ModuleLoader__.load` 外壳、只导出 `inject/apply`，核心逻辑都在闭包里，自写 DOM 桩成本高且失真。当前用 `static.test.mjs` 做语法、常量、资源与前后端契约检查；真正的客户端回归建议在 Electron/浏览器环境补 smoke test。
- **真实 HTTP 栈**：keep-alive、分块传输、请求体超限后 `resume()` 对连接复用的影响、HEAD 底层行为。
- **真实 pluginManager / DSH 组合包加载**：pnpm 安装、HMR `restart-required` 语义、`cordis.patch.yml` 生效、启用/禁用后的实际界面切换。
- **视觉与选择器**：`skin.css` 与 DSH 0.4.0-rc.1 实际 DOM/哈希类名的匹配（SELECTORS.md 审计）、浅色外观兜底、Windows 标题栏 shadow root。
- **安全实测**：真实浏览器跨源请求、CSP 在真实浏览器中的执行、已安装副本与真实 profile 的行为。
