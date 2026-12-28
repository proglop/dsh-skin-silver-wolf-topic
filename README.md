# 银狼 · 像素骇入

[![npm version](https://img.shields.io/npm/v/dsh-skin-silver-wolf-topic.svg)](https://www.npmjs.com/package/dsh-skin-silver-wolf-topic)
[![license](https://img.shields.io/npm/l/dsh-skin-silver-wolf-topic.svg)](https://github.com/proglop/dsh-skin-silver-wolf-topic/blob/main/LICENSE)
[![DSH](https://img.shields.io/badge/DSH-0.4.0--rc.1-4c5cff.svg)](https://github.com/deepseek-ai)

面向 **DeepSeek Harness Desktop** 的可调校深色像素皮肤：蓝紫底、4px 像素网格、实心面板、直角 UI、聊天区中央银狼装饰、主题调校面板与三态工具小窗，并**内置多皮肤管理器**。它不依赖旧的 `dsh-skin-manager` 插件，安装一个包即可同时获得视觉皮肤和「设置 → 皮肤」管理页。

A tunable, dark-only, blue-violet pixel skin for DSH Desktop with a built-in multi-skin manager, accent/motion/wallpaper/hack-window controls and live tool windows. It ships its own **Settings → Skins** page and does **not** depend on the legacy `dsh-skin-manager` package.

当前版本：**2.1.0**（适配 DSH Desktop **0.4.0-rc.1**）。版本号以 `package.json`、`lib/client.js` 的 `VERSION` 与 `CHANGELOG.md` 为准；`skin.json` 只记录 `dshCompatibility`（当前 `0.4.0rc1`），不是版本号来源，也不能代替 `package.json` 的 `engines.dsh`（当前为 `^0.4.0-rc.1`）。

![银狼 · 像素骇入预览](https://raw.githubusercontent.com/proglop/dsh-skin-silver-wolf-topic/main/preview/dark.webp)

*界面效果预览；角色素材与截图不随 MIT 授权，说明见下方「许可与素材权利」。*

## 目录

- [功能概览](#功能概览)
- [视觉主题](#视觉主题)
- [内置多皮肤管理器](#内置多皮肤管理器)
- [银狼骇入窗口](#银狼骇入窗口)
- [环境要求](#环境要求)
- [安装](#安装)
- [使用](#使用)
- [本地数据与重置](#本地数据与重置)
- [兼容性与已知限制](#兼容性与已知限制)
- [开发与发布](#开发与发布)
- [许可与素材权利](#许可与素材权利)
- [文件结构](#文件结构)

## 功能概览

| 功能 | 说明 |
|---|---|
| 视觉皮肤 | 蓝紫深黑画布、4px 像素格栅、两处霓虹渐变、实心面板、直角 UI；焦点环为品牌蓝 |
| 主题调校 | 设置 → 皮肤 →「银狼 · 主题调校」：强调色三档、动效三档、壁纸开关/透明度/位置、骇入窗口开关/上限/清空小窗口，全部即时生效 |
| 壁纸 | 聊天区中央银狼装饰（`webp`，1160×1080），随侧栏收展平移、随聊天区/窗口宽度自适应；默认显示、不透明度 19%、位置居中；无手动宽度滑杆 |
| 多皮肤管理器 | 设置 → 皮肤：列表、预览、切换、恢复官方、导入本地皮肤、卸载；Host 把当前选择持久化到 profile，`localStorage` 只做缓存 |
| 浅色兜底 | DSH 切到浅色外观时仍强制使用同一套深色皮肤；主界面、设置页、菜单和 portal 共用皮肤 token |
| 骇入窗口 | 工作状态大窗口（工作时间、流动进度、最近活动行）+ 工具调用三态小窗（运行中… / 已完成√ / 失败×） |
| 小窗口上限 | 18 个预设位置槽位循环使用；同时在场上限由 `hackMaxWindows` 控制（1–40，默认 18，FIFO 移除）；运行中窗口最多同时 3 个 |
| 提问联动 | 进入问答/计划确认的 pending interaction 时清空并暂停小窗口，大窗口显示回答提示，回答后恢复 |
| 站点与安全 | 管理 API 仅 owner peer 可访问并校验 Origin/Host 同源（含协议）；JSON 请求体上限 64 KiB；预览图 realpath 防逃逸、8 MiB 上限、ETag/304；导入校验真实路径与附带的 patch 文件；管理器不能卸载或导入自身 |
| 无障碍 | 加载/错误/空态 + 重试、`role=alert`/`role=status`、aria-label、预览 Esc 关闭与自动聚焦、装饰层 `aria-hidden`、`prefers-reduced-motion` 与 `forced-colors` 基础支持 |
| 依赖 | 无外部字体、无外部管理器依赖；bundle patch 只插入一行 `ui-skin-silver-wolf` |

## 视觉主题

- **配色**：深黑蓝紫底，默认强调色为银蓝；`body[data-dsh-silver-wolf]` 上可设 `data-sw-accent="matrix"`（骇客绿）或 `"crimson"`（绯红警报），默认 `silver` 时移除该属性。三套预设只切换强调色与骇入层调色，不改变深色画布。粉红只用于停止按钮、活动标记、选中标签下划线、当前会话条、设置导航高亮与提问提示；焦点环为品牌蓝 `--sw-blue-500`，不是粉红。
- **动效三档**：`body[data-sw-motion]` 为 `full`（默认，全部动效）、`lite`（保留扫描线装饰与静态进度条，停用按钮闪烁和骇入动画）或 `off`（全部静止）。系统 `prefers-reduced-motion: reduce` 始终优先，效果至少降到 `lite`，按钮闪烁在 `lite`/`off` 下都不运行。
- **像素结构**：4px 像素点阵/细格栅画在稳定的 body 画布和输入器内层；设置页、弹出菜单、tooltip、审批/问题卡片、文档预览等使用实心底与硬边投影，不使用毛玻璃。
- **直角兜底**：全局 `border-radius: 0 !important`，并把 `--dsw-radius-xs/sm/md/lg/xl/panel` 设为 `0px`、`--dsw-corner-shape` 设为 `square`；SVG 图标内部圆形路径不在 CSS 圆角控制范围内。
- **token 作用域**：皮肤语义 token 挂在 `html body[data-dsh-silver-wolf]`，特异性高于官方 `body[data-ds-dark-theme]`，因此设置窗口、portal 和 0.4.0 组件也能继承皮肤色，而不受样式加载顺序影响。
- **浅色外观**：皮肤激活时会强制 `data-ds-dark-theme`，并在 body 上维护 `data-dsh-silver-wolf`；主界面、设置页、外部插件侧栏（如 `dsh-context`）都按深色皮肤显示。
- **壁纸**：`assets/silver-wolf-chat.webp` 作为 `.sw-wallpaper-frame` 插入 `[data-conversation-content]`，宽度为 `min(96%, 1200px, calc(92vh * 1.074))`；位置由 body 变量 `--sw-wallpaper-top` 控制（偏上 40%、居中 47%、偏下 54%），不透明度由 `--sw-wallpaper-opacity` 控制（设置范围 6–60%，默认 19%）。首屏 hero 位置为 `calc(var(--sw-wallpaper-top) - 3%)`、不透明度为 `min(0.75, 当前不透明度 × 1.7)`；对话 active 使用设定值。窄屏（≤720px）使用更小宽度上限。壁纸可在调校区关闭，关闭后不挂载节点。
- **银狼部件**：品牌行 `SW // VIP` 徽章、方形头像框、小像素头像徽章；品牌行徽章在 ≤1080px 时隐藏，避免挤压侧栏开关。头像徽章资源为 `assets/silver-wolf-badge.png`。
- **动效**：发送/停止按钮有像素扫描线；按钮闪烁由单一调度器驱动，每按钮独立随机 5–60 秒，最多跟踪 300 个按钮，节点断开即清理；遵守 `prefers-reduced-motion` 与动效档位，并避免对整幅壁纸做持续重滤镜。
- **设置页/portal**：设置窗口、弹出菜单、对话框、tooltip、分隔线、控件与卡片共用一套实心规则；设置面板 `.AnXs9G_panel` 与侧栏设置对话框使用右上 18px、左下 26px 的非对称切角，不重写第三方插件的硬编码颜色。管理器页面在官方外观或其他皮肤下跟随 DSH 主题 token（圆角用 `--dsw-radius-*`）；银狼激活时改为直角与皮肤 token，主按钮使用 `--sw-blue-600`（默认银蓝，随强调色预设切换），危险按钮与错误提示使用 `--dsw-alias-state-error-primary`，焦点使用 `--swm-cyan`。

## 内置多皮肤管理器

管理器由本包自带，入口为 **设置 → 皮肤**（`settings.section` 的 `id=skins`、`order=20`）；它不依赖外部 `dsh-skin-manager`。

### 页面能力

- **列表**：扫描当前 profile 的 `node_modules`（含 scoped 包与链接目录），读取带合法 `skin.json` 的皮肤包，与 `pluginManager.listBundles()` 的已安装/启用/可移除/错误状态合并；Host 计算当前 `active`，客户端把结果写回 `localStorage` 缓存。卡片显示版本、管理器/当前使用/待重启/id 冲突徽章，以及 `error` 码；缩略图加载失败时回退为首字。
- **加载、错误与空态**：首次加载显示 `role=status` 的“正在读取皮肤列表…”；错误态 `role=alert` 并提供“重试”按钮；成功但无皮肤时显示空态；操作错误与通知分别使用 `role=alert` 与 `role=status`（`aria-live=polite`）。
- **预览**：点击“预览”弹出弹窗，支持 Esc 关闭、点击遮罩关闭、自动聚焦关闭按钮、`role=dialog`/`aria-modal`/`aria-labelledby`；预览图加载失败显示错误文案。Host 路由按 `package` 直读 `skin.json` 声明的预览图，只允许包内相对路径，`realpath` 校验防目录/符号链接逃逸，上限 8 MiB，按扩展名返回 MIME，提供 ETag/304，缓存头为 `private, max-age=60`。预览优先取 `preview.dark`，其次任意受支持的图片扩展名。
- **切换**：点击“使用”发送 `{ active, package }`（`package` 优先，解决重复 `id` 的歧义）。Host 先启用目标 bundle，再关闭其他受管非管理器皮肤，失败时按相反顺序回滚；宿主管理器包始终保持启用。返回 `active` 由 Host 校验，`restartRequired` 为 true 时页面提示**完全退出 DSH 并重新打开**，否则自动重新载入界面。切换到 `official` 时关闭所有受管非管理器皮肤。
- **恢复官方外观**：隐藏银狼视觉层与骇入窗口，但管理器页面仍然保留，方便再次启用。
- **导入本地皮肤**：使用目录选择器选择绝对目录；Host 用 `realpath` 解析并校验目录存在、`package.json` 的 `name` 为合法包名、`skin.json` 是对象、`package.json` 的 `dsh.bundle.patch` 是非空字符串且指向包内真实文件，并禁止导入管理器自身包。通过 `pluginManager.installBundle(directory, { enabled: false })` 安装但不启用，不抢占当前外观；成功后刷新列表，需要重启时给出提示。
- **卸载皮肤**：第一次点击“卸载”进入确认态，5 秒内再次点击“确认卸载”才执行；不允许卸载管理器自身。若卸载的是当前皮肤，先切回 `official`。Host 在皮肤启用时先禁用再 `removeBundle`，删除失败会恢复启用并返回错误；成功后刷新列表。
- **主题调校**：**设置 → 皮肤 →「银狼 · 主题调校」**，写入 `dsh.skin-settings.v1` 的 `silver-wolf` 切片并即时应用到 body（无需重启）：
  - 强调色 `accent`：`silver`（银蓝，默认）/ `matrix`（骇客绿）/ `crimson`（绯红警报）；对应 body `data-sw-accent`（`silver` 时移除属性）。
  - 动效强度 `motion`：`full`（默认）/ `lite` / `off`；对应 body `data-sw-motion`。
  - 壁纸 `wallpaperEnabled`（默认 true）、`wallpaperOpacity`（6–60，默认 19，百分比）、`wallpaperPosition`（`top` / `center` / `bottom`，默认 `center`）；对应 body CSS 变量 `--sw-wallpaper-opacity` 与 `--sw-wallpaper-top`。
  - 骇入窗口 `hackEnabled`（默认 true）、`hackMaxWindows`（1–40，默认 18）。上限同时提供滑杆与数字框：滑杆即时写入；数字框只改草稿，失焦或 Enter 才提交并夹取到 1–40，非法或空值恢复为上次合法值，不会突然写回 18。
  - 「清空小窗口」按钮派发 `CustomEvent('dsh:silver-wolf-command', { detail: { command: 'hack-clear' } })`，只清空当前小窗口，不改变上限。
- **加载后的重启提示**：切换、导入或卸载返回 `restartRequired: true` 时页面给出重启说明；只刷新界面不一定能加载新 bundle。

### 管理器 API 与实现边界

Host 端（`lib/index.js`）仅在本包激活期间注册 `/api/skin-manager/*`，全部为 JSON（成功与错误均带 `X-Content-Type-Options: nosniff`、`Cache-Control: no-store`）：

| 方法与路径 | 请求 | 成功响应 / 语义 |
|---|---|---|
| `GET/HEAD /api/skin-manager/list` | — | `200 { managerPackage, managerAvailable, active, skins }`；`skins` 每项含 `id/name/nameEn/description/version/package/preview/manage/enabled/removable/manager/order/error/idConflict`，不泄漏 `previewPath`。`listBundles()` 失败时返回 `503`。 |
| `GET/HEAD /api/skin-manager/preview?package=<包名>` | — | 返回声明图片字节；`ETag`/`304`，`Cache-Control: private, max-age=60`；缺 `package`/未知包/无预览/逃逸/文件不存在为 `400`/`404`，格式不支持 `415`，超过 8 MiB 为 `413`；SVG 附加 `Content-Security-Policy: default-src 'none'; sandbox`。 |
| `POST /api/skin-manager/activate` | `{ active, package? }` | `200 { active, changed, restartRequired, restartReason, persisted }`。`package` 优先；只给 `active` 且多个皮肤共享同一 `id` 时 `409`，未知皮肤 `404`，缺少或非可切换组合包 `400`。先启用目标再禁用其它，任一步失败会回滚已变更的 bundle。 |
| `POST /api/skin-manager/import` | `{ path }` | `200 { package, restartRequired, restartReason }`。路径需为绝对路径且经 `realpath` 解析为存在的目录；包名合法、`skin.json` 为对象、`dsh.bundle.patch` 为非空字符串且文件存在、非管理器自身，否则 `400`。 |
| `POST /api/skin-manager/uninstall` | `{ id?, package? }` | `200 { package, restartRequired, restartReason }`。`package` 优先；重复 `id` 且未给 `package` 为 `409`；管理器自身/非受管/不可移除为 `400`；找不到为 `404`。删除失败时恢复原启用状态。 |

- **访问边界**：管理路由只接受 owner peer（`peer.principal.kind === 'owner'`），否则 `403`；`Origin` 存在时必须与请求 `Host` 的 host 相同，且协议与当前连接匹配（HTTP/HTTPS），缺失 `Origin` 放行，畸形或不匹配 `Origin` 返回 `403`。资产路由 `/skin-assets/silver-wolf/*` 不做同源校验，只提供只读白名单文件。
- **请求与错误**：POST 请求体必须是非空 JSON 对象；格式非法/为空/非对象为 `400`，超过 64 KiB 为 `413`。方法不匹配为 `405` 并带 `Allow`；未知路径 `404`；错误统一为 JSON `{ error }`。`PluginManager` 的 `ChangeResult` 支持直接与 Remote `{ value }` 包装；`stop-profile`/`not-bundle`/`already-installed`/`not-removable`/`management-required`/`bundle-in-use`/`invalid-spec`/`unsupported-platform`/`incompatible-version` 等错误码映射为中文并返回 `409`（`incompatible-version` 附带最多 3 个不兼容包名），`operation-error` 透传截断到 600 字符的 diagnostic 并以 `500` 返回；未返回结果/未知应用状态为 `502`。
- **持久化**：`activate` 成功后 Host 以临时文件 + rename 原子写入 `<profile>/silver-wolf-manager-state.json`（`{ version: 1, active, updatedAt }`），响应中的 `persisted` 表示写盘是否成功。`list` 的 `active` 由 Host 结合已启用 bundle 与持久化偏好计算；`localStorage` 的 `dsh.skin-manager.active.v1` 只作为乐观缓存，供首屏与 Host 不可达时兜底。卸载当前皮肤时会把持久化 `active` 写回 `official`。
- **并发与缓存**：`activate`/`import`/`uninstall` 通过同一 Promise 队列串行执行，避免两次切换交错。文件系统扫描有 2 秒缓存，预览解码结果有 3 秒缓存；变更操作成功后清空相关缓存。列表与预览的响应不缓存（`no-store`），预览字节本身使用 ETag/304 与 `private, max-age=60`。
- **资产路由**：`/skin-assets/silver-wolf/` 只允许 `GET`/`HEAD`，按固定白名单提供 `skin.css`、`assets/silver-wolf-chat.webp`、`assets/silver-wolf-badge.png`、`assets/icons/silver-wolf.png`、`assets/hack/child_window_logo.png`、`assets/hack/main_window_logo.svg`；不提供 `assets/original/*`、旧 PNG 或 `package.json`。URL 带 `v=` 参数时返回 `Cache-Control: public, max-age=31536000, immutable`，未带 `v` 时为 `no-cache`；支持 ETag/304；URI 解码失败返回 `400`，其它方法 `405`（`Allow: GET, HEAD`）。
- **客户端契约**：`exports.inject = ['slots', 'uiWorkspace', 'sessions', 'uiSession', 'uiSession:sessionStatus']`，通过 `settings.section` 注册设置页，通过 `conversation.session.header.utilities` 的桥接组件绑定当前会话；提问状态优先读取 `uiSession:sessionStatus` 服务，并保留事件兜底。

> 管理器本体始终作为宿主包保持启用；「恢复官方」或切换到其他皮肤时，只是跳过/关闭皮肤视觉层，管理器页面不会消失。

## 银狼骇入窗口

![银狼骇入窗口：大窗口与多个小窗口](https://raw.githubusercontent.com/proglop/dsh-skin-silver-wolf-topic/main/preview/hack-windows.webp)

*银狼骇入窗口效果：中央为「银狼工作中」大窗口，周围为工具调用产生的状态小窗口。*

- **大窗口**：DSH 进入工作状态时回到桌面中央，标题为「银狼工作中」，显示「工作时间」计时、单块流动进度条和底部最近活动行。可按住拖动，位置像素级限制在视口内；非工作状态时整块移到视口下方并禁用指针事件，重新进入工作状态时回到中央。每次进入工作状态重新开始计时；活动行显示最近事件（思考文本取尾部 60 字符，事件文本截断到 64 字符）。
- **小窗口三态**：`tool/call` 按 `callId` 弹出 `running`（运行中…）；`tool/result` 按 `message.toolCallId`（回退 `data.callId` / `data.source.callId`）并依据 `message.isError === true` 或 `data.error !== undefined` 切换为 `done`（已完成√）或 `error`（失败×）。运行中的小窗口最多同时 3 个，第 4 个运行调用到来时最早的那个自动转为 `done`；`turn/end` 结算所有仍在运行的窗口为 `done`。没有 `callId` 的调用弹出 running 后 1.4 秒自动转 `done`；找不到对应窗口的结果事件直接忽略，未配对的结果不会让小窗口永久卡在 running。
- **位置与数量**：小窗口循环使用 18 个预设位置槽位，宽 `min(300px, 68vw)`，按视口尺寸逐像素 clamp 在视口内（保留 4px 边距）。同时在场上限由 `hackMaxWindows` 控制（1–40，默认 18），超出上限按先进先出移除；这是数量上限，与 18 个位置槽位和“运行中最多 3 个”是三个独立规则。
- **交互**：根层 `.swh-root` 与小窗正文 `pointer-events: none`，装饰层带 `aria-hidden="true"`；只有大窗口整体和小窗口标题栏可拖动/接收指针。大窗口/小窗拖动开始时读取一次位置和边界，移动过程只写 `transform: translate3d(...)` 并用 `requestAnimationFrame` 合并，松开时写回 `left/top`；拖动期间暂停新小窗生成，不暂停按钮闪烁。点击小窗标题栏会在非 running 状态下关闭小窗（移动超过阈值视为拖动）；右上角关闭按钮 24×24、`tabindex=-1`，点击始终关闭。无任务时大窗口移出视口且不接收指针。
- **提问步骤联动**：优先读取 `uiSession:sessionStatus`（兼容 `uiSession.sessionStatus` 回退路径）的 `pendingInteraction`，`kind` 为 `question` / `plan-review`（或无 kind）时立即清空所有小窗口并暂停新生成，在大窗口「工作时间」上方显示「问你点事，回答我就行」；`tool/call` 名为 `ask_user_question` / `user_question` / `request_user_input` 作为事件兜底。回答/`tool/result`/`turn/end`/`user/message` 后清除提示并恢复。
- **历史不重放**：绑定到会话时先记录已有事件的最新 `seq`，连接/切回一个正在运行或已完成的会话不会把历史工具调用重新弹成新窗口。
- **配置**：可在「设置 → 皮肤 → 银狼 · 主题调校 → 骇入窗口」开关（`hackEnabled`）、调整上限（1–40，默认 18）或点击「清空小窗口」；关闭后整个骇入层不挂载，重开立即恢复。所有计时器、监听器、拖动 global 监听与 DOM 都在插件卸载或切换时清理。

## 环境要求

| 项目 | 要求 |
|---|---|
| DSH | **Desktop 0.4.0-rc.1** 为当前验证基准；`package.json` 声明 `engines.dsh: "^0.4.0-rc.1"`。旧版本未验证，选择器与服务调用已按 0.4.0 清理，不再提供旧哈希兼容层 |
| 外观 | 强制蓝紫深色：即使 DSH 切到浅色外观，主界面、设置页和菜单也使用同一套深色皮肤 |
| 平台 | Windows Desktop 优先；其他平台未做完整验证 |
| 包管理器 | 由 DSH 插件管理器处理（桌面端内部使用 pnpm）；不需要单独安装旧管理器 |

> Desktop 是 Electron 保留 profile。**不要**使用 `dsh plugin --profile desktop add ...`；请使用设置里的**插件 → 安装第三方插件**入口。桌面端 profile 的依赖由插件管理器写入，升级或安装后通常要**完全退出 DSH**再重新打开。

## 安装

### 方式 A：从 npm 安装（发布后）

DSH 桌面端打开 **设置 → 插件 → 安装第三方插件**，填写包名：

```text
dsh-skin-silver-wolf-topic
```

如果当前插件管理器要求显式指定源，可按它支持的语法填写（部分版本接受 `npm:` 前缀，具体以当前管理器支持为准）。安装完成后按**设置 → 皮肤**页面的提示**完全退出 DSH 并重新打开**。本包会同时注册 `ui-skin-silver-wolf` bundle 行和内置管理器页面，**不要**再单独安装 `dsh-skin-manager`；若之前装过旧的 `dsh-skin-manager`，建议一并移除以免出现重复的设置分区。

### 方式 B：从 GitHub 安装

```text
github:proglop/dsh-skin-silver-wolf-topic
```

GitHub 源安装可能受 pnpm 的 git 依赖安全策略影响；若安装失败，查看 `%USERPROFILE%\.dsh\profiles\desktop\pnpm-workspace.yaml`，必要时按 INSTALL.md 的说明临时调整 `blockExoticSubdeps`，安装完成后改回。

### 方式 C：本地 `.tgz` / 包目录安装（开发/离线）

在插件安装入口选择本仓库最新的 tgz，例如 `dist/dsh-skin-silver-wolf-topic-2.1.0.tgz`，或解包后选择包含 `package.json` 的目录。安装后需要完全退出并重新打开 DSH。npm 发布包只包含 `package.json` 的 `files` 白名单；仓库里的 `dist/` 不在 npm 包内。

### 升级与卸载

- **升级**：在插件管理器里重新安装新版本或新 tgz，完全退出并重启 DSH。升级后确认 profile 的 `node_modules\dsh-skin-silver-wolf-topic` 目录仍有完整的 `package.json`、`lib/`、`assets/silver-wolf-chat.webp`、`assets/silver-wolf-badge.png`、`assets/icons/`、`assets/hack/`、`preview/` 和 `skin.json`。
- **卸载**：先在 **设置 → 皮肤** 点击“恢复官方”关闭皮肤视觉层，再在插件管理器卸载本包。卸载后管理器页面随包一起消失；管理器生命周期与本包相同。
- **故障排查**：安装细节、版本核验、API 状态码（409/413/503）、pnpm `EPERM` 导致升级后包文件缺失的恢复步骤见 [INSTALL.md](INSTALL.md)。

## 使用

1. 完全退出 DSH，再重新打开。
2. 进入 **设置 → 皮肤**。
3. 在皮肤列表中选择“银狼 · 像素骇入”，或导入其他本地皮肤包；卡片上的预览按钮可查看效果。
4. 点击“恢复官方”只关闭皮肤视觉层，管理器页面仍保留。
5. 在 **银狼 · 主题调校** 中调整强调色、动效强度、壁纸显示/不透明度/位置、骇入窗口开关与上限；设置即时生效并保存到本机。
6. 工作状态时，银狼骇入大窗口出现在桌面中央；工具调用时弹出三态小窗口（运行中…/已完成√/失败×），可用「清空小窗口」立即收起全部小窗。
7. 进入提问步骤时小窗口自动收起并显示回答提示，回答后恢复。
8. 切换皮肤或导入/卸载后，如果页面提示需要重启，请**完全退出 DSH** 再打开；单纯刷新界面不一定能让插件包变更生效。

## 本地数据与重置

皮肤只向浏览器 `localStorage` 写入少量 UI 偏好，不写入会话内容或远程服务；当前激活皮肤由 Host 持久化到 profile 文件：

| 键/文件或事件 | 内容 | 说明 |
|---|---|---|
| `dsh.skin-settings.v1` | JSON，`silver-wolf` 切片：`{ "silver-wolf": { "accent": "silver", "motion": "full", "wallpaperEnabled": true, "wallpaperOpacity": 19, "wallpaperPosition": "center", "hackEnabled": true, "hackMaxWindows": 18 } }` | 银狼主题调校的全部偏好；非法值读取时回退默认值，透明度夹到 6–60、上限夹到 1–40 |
| `dsh:skin-setting-change` | `CustomEvent`，`detail` 为 `{ skinId: 'silver-wolf', key, value, settings }` | 设置变化时派发，供视觉层与骇入层即时更新；同时监听 `storage` 事件同步同一浏览器的其他窗口 |
| `dsh:silver-wolf-command` | `CustomEvent`，`detail` 为 `{ command: 'hack-clear' }` | 「清空小窗口」按钮使用；仅清空当前小窗口，不改动设置 |
| `dsh.skin-manager.active.v1` | 当前激活皮肤 id 的 `localStorage` 缓存，默认 `silver-wolf`；`official` 表示关闭视觉层 | 只是乐观缓存；实际选择以 Host 的 `list.active` 与 profile 状态文件为准 |
| `<profile>/silver-wolf-manager-state.json` | Host 写入的 `{ "version": 1, "active": "...", "updatedAt": "..." }` | 由管理器切换/恢复官方/卸载当前皮肤时原子写入；写盘失败不影响本次切换，但响应 `persisted` 为 false |

重置方法：在 **设置 → 皮肤** 恢复官方/重新选择银狼，或在浏览器/开发者工具中清除上述 `localStorage` 键后重新打开 DSH；如需同时重置 Host 持久化的当前选择，完全退出 DSH 后删除 profile 下的 `silver-wolf-manager-state.json`，再重新打开 DSH 并在「设置 → 皮肤」中重新选择。管理器不会修改第三方插件文件。

## 兼容性与已知限制

- 当前只验证 **DSH Desktop 0.4.0-rc.1**；`package.json` 的 `engines.dsh` 为 `^0.4.0-rc.1`。更早的 DSH 版本未验证，旧 CSS module 哈希选择器（如旧布局、旧对话、旧卡片与旧文档预览哈希）已清理；CSS module 哈希类名可能随 DSH 升级变化，技术细节与审计方法见 [SELECTORS.md](SELECTORS.md)。
- 0.4.0 的关键映射已切到 `mP3x-q_*`、`wtg9ga_*`、`an3WzG_*`、`GRgSLq_*`（发送/停止，含 `:has(svg > rect)`）、`AnXs9G_panel`（带切角）、`[data-code-viewer]`、`.V7pFBG_pageBar:is([data-plugin-bar], [data-natural])::before`（插件管理页粘性标题网格）等；旧 `NYOO6G_*`、`BynINW_*`、`Dc7zOa_*`、`j_8BDW_*`、`wCInkW_*` 等规则不再使用。
- **左上角“应用 / 编辑”按钮**位于 Windows 标题栏的 preload shadow root 中，皮肤会注入样式将其改为直角与皮肤配色；**点击后弹出的系统菜单弹层**由 Windows 原生绘制，其圆角与样式无法由 CSS 修改。
- **Windows 原生标题栏、窗口圆角、内嵌浏览器/iframe/canvas 终端内容**不在皮肤作用域内；SVG 图标内部圆形/圆角路径也不受 CSS 圆角控制。
- 本包不重写第三方插件；第三方插件的硬编码颜色和组件布局不受本皮肤控制，仅对 `.lc-*` 等少量已知外部区域提供深色兜底。
- `forced-colors: active` 下使用系统 `Highlight`/`Canvas` 并隐藏壁纸与骇入装饰层；高对比度系统主题的实际效果以 Windows/浏览器为准。
- 预览图是压缩后的真实桌面窗口截图（webp），为隐私裁掉了底部无关组件；其版权状态见下节与 [ASSETS.md](ASSETS.md)。
- `assets/original/*` 与旧 PNG 仅保留在仓库中作来源/压缩存档，不随 npm 包发布，也不由资产路由提供；npm 包内使用 `assets/silver-wolf-chat.webp` 与 `preview/*.webp`。
- 安装后若 `node_modules\dsh-skin-silver-wolf-topic` 缺少 `package.json`/`lib`，通常不是主题样式问题，而是升级时 pnpm 在运行中的目录上遇到 `EPERM`；先按 INSTALL.md 的恢复步骤重装完整包，再重启 DSH。
- 修改源码后需要重新 `npm pack` 并重新安装到 profile；只改仓库文件不会自动同步到运行中的 profile。
- 管理器 API 在 `PluginManager.listBundles()` 不可用时返回 `503`；`activate`/`import`/`uninstall` 的 `stop-profile`、版本不兼容、重复 id 等失败会以中文错误与对应 4xx 状态显示，页面不会在失败时假装已切换。

## 开发与发布

包内容由 `package.json` 的 `files` 白名单控制（当前 20 个文件），仓库中的 `tests/`、`.check/`、`vendor/` 和 `dist/` 不进入 npm tarball；`assets/original/*` 与旧 PNG 也不在 `files` 中。发布前：

```sh
node --check lib/index.js
node --check lib/client.js
npm pack --dry-run --json   # 检查实际进入 tarball 的文件
npm pack --pack-destination ../dist
npm publish --access public
```

回归测试位于仓库根目录的 `tests/`（不在 `files` 白名单内，见 `tests/README.md`）：

```sh
# 在仓库根目录运行（本工作区为 silver-wolf-topic/）
node --test tests/*.test.mjs
```

测试只依赖 Node 内置模块，导入工作副本的 `lib/index.js`，不会读写已安装副本或真实 profile；若 `tests/README.md` 中的测试命令有更新，以 `tests/README.md` 为准。

发布/升级前应同步更新：

1. `package.json` 的 `version` 与 `engines.dsh`；
2. `lib/client.js` 顶部的 `VERSION`（与 `localStorage`/缓存版本保持一致）；
3. `skin.json` 的 `dshCompatibility`（当前 `0.4.0rc1`）与 `modes`（当前仅 `["dark"]`）；
4. `CHANGELOG.md`、`README.md`、`INSTALL.md`、`SELECTORS.md`、`ASSETS.md` 中的版本、兼容性、资产与预览说明；
5. 本地 tgz 的 SHA256 和 `dist/SHA256SUMS.txt`（如使用本地发布流程）。

`npm publish` 需要 npm 账号登录和发布权限；本仓库文档不会自动执行推送或发布。

## 许可与素材权利

本仓库的**代码与文档**（`package.json`、`cordis.patch.yml`、`skin.json`、`skin.css`、`lib/`、`*.md`）采用 **MIT** 许可，详见 [LICENSE](https://github.com/proglop/dsh-skin-silver-wolf-topic/blob/main/LICENSE)。

**角色、截图与图像素材的权利归原作者（HoYoverse / miHoYo 及各自权利人）所有，不包含在 MIT 许可中。** 这包括 `assets/silver-wolf-chat.webp`、`assets/silver-wolf-badge.png`、`assets/icons/silver-wolf.png`、`assets/hack/` 下的骇入窗口图、`assets/original/`、以及 `preview/dark.webp`、`preview/hack-windows.webp` 和仓库中的旧 PNG 存档。它们来源于对官方素材的提取、裁剪、压缩或描改，不构成本仓库可再许可的原创作品；本仓库只对代码和文档授予 MIT，不对角色 IP 或图像素材授予任何许可。更完整的清单、尺寸/体积与权利说明见 [ASSETS.md](ASSETS.md)。

> **发布到 npm 前请注意**：公开 npm 包会一并公开分发上述素材和截图。若你没有公开分发这些角色素材的权利，请不要直接发布包含这些图片的公开包，或改用私有 registry / 本地安装，或在发布前按 ASSETS.md 移除相关文件并同步修改 `package.json` 的 `files`、`skin.json` 与文档。

银狼（Silver Wolf）的角色名称、形象及相关知识产权归 **HoYoverse / miHoYo** 所有。本项目是粉丝作品，与 HoYoverse / miHoYo 及 DeepSeek 官方无隶属关系。

## 文件结构

<details>
<summary>点击展开</summary>

```text
dsh-skin-silver-wolf-topic/
├─ package.json
├─ cordis.patch.yml        # 唯一的 ui-skin-silver-wolf bundle 行
├─ skin.json               # 皮肤清单；preview.dark 指向 preview/dark.webp
├─ skin.css                # 真实加载的皮肤样式（2.1.0，0.4.0-rc.1 基准）
├─ lib/
│  ├─ index.js             # 资产路由 + 内置多皮肤管理 API + active 持久化
│  └─ client.js            # 皮肤视觉注入 + 主题调校 + 设置页管理器 + 骇入窗口
├─ assets/
│  ├─ silver-wolf-chat.webp        # 壁纸（1160×1080，~107 KB，随包发布）
│  ├─ silver-wolf-badge.png        # 头像/品牌徽章
│  ├─ icons/silver-wolf.png        # 插件图标
│  ├─ hack/                        # 骇入窗口图标（main_window_logo.svg / child_window_logo.png）
│  └─ original/                    # 来源存档（仅仓库，不进 npm 包）
├─ preview/
│  ├─ dark.webp             # 压缩预览（1676×993）
│  └─ hack-windows.webp     # 骇入窗口预览（1920×1080）
├─ screenshots.json         # 指向 preview/dark.webp 与 preview/hack-windows.webp
├─ README.md
├─ INSTALL.md
├─ SELECTORS.md
├─ CHANGELOG.md
├─ LICENSE
├─ ASSETS.md
└─ tests/                  # Node 内置测试（不随 npm 包发布）
```

> 仓库中可能同时保留 `assets/silver-wolf-chat.png`、`preview/dark.png`、`preview/hack-windows.png` 作为压缩前存档；它们不在 `package.json.files` 中，不会进入 npm 包，也不由资产路由提供。`tests/` 目录不在 `files` 白名单内，同样不会进入 npm 包。

</details>

安装说明：[INSTALL.md](INSTALL.md)  
选择器与审计：[SELECTORS.md](SELECTORS.md)  
变更历史：[CHANGELOG.md](CHANGELOG.md)  
素材权利：[ASSETS.md](ASSETS.md)
