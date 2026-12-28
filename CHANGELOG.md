# Changelog

本项目版本号遵循语义化版本；`dshCompatibility` 表示已验证的 DSH Desktop 版本。每个条目按时间倒序排列，最新版本在最上方；条目内容是该版本对用户可见的变更摘要，详细操作与排查请配合 [README.md](README.md)、[INSTALL.md](INSTALL.md)、[SELECTORS.md](SELECTORS.md) 阅读。

## 本文件说明

- **版本号**：`package.json`、`lib/client.js` 顶部 `VERSION` 与 npm tarball 版本保持一致；`skin.json` 的 `dshCompatibility` 单独记录 DSH 兼容基准，不参与 npm semver。
- **适用范围**：2.1.x 起以 **DSH Desktop 0.4.0-rc.1** 为唯一验证基准；旧版本未再验证，选择器与旧哈希回退已按 0.4.0 清理。1.x～2.0.x 条目记录了从 0.2.2-rc.1 到 0.3.0 系列的适配、内置多皮肤管理器、骇入窗口、主题调校/视觉修复等历史，仅供追溯，不再代表当前已验证范围。
- **变更分类**：同一版本内通常按“适配/修复/新增/文档”顺序描述；界面哈希与 token 细节见 `SELECTORS.md`，安装、升级、数据清理和发布步骤见 `INSTALL.md`。
- **未发布状态**：本文件只记录仓库中的版本变化；是否已推送到 GitHub、是否已发布到 npm，以实际仓库/registry 状态为准。维护者发布前请核对 `package.json` 的 `version`、tgz 校验和与 `README.md` 的版本说明。

### 版本与 DSH 兼容速查

| 皮肤版本 | 验证的 DSH Desktop 基准 | 主要主题 |
|---|---|---|
| 2.1.1 | 0.4.0-rc.1 | 移除 composer 编辑区聚焦时的青色下划线；版本号递增以刷新 immutable 资源缓存 |
| 2.1.0 | 0.4.0-rc.1 | 主题调校、工具三态小窗、Host 持久化 active、管理 API 安全/缓存/错误语义、性能与无障碍改进、webp 资产 |
| 2.0.3 | 0.3.0-rc.4 | 同步兼容声明，补充文档，保留完整包恢复说明 |
| 2.0.2 | 0.3.0-rc.3 | 审批 `rejectCountdown` / 提问自动拒绝状态样式 |
| 2.0.1 | 0.3.0-rc.2 | 骇入窗口预览图与文档补充 |
| 2.0.0 | 0.3.0-rc.2 | 正式 2.0 版本：内置管理器、骇入窗口与 0.3.0 适配汇总 |
| 1.3.6 | 0.3.0-rc.2 | 插件管理页粘性标题补 4px 网格 |
| 1.3.5 | 0.3.0-rc.2 | 提高 token 特异性，修复设置页/侧栏/会话面板/Windows 顶部按钮配色 |
| 1.3.4 | 0.3.0-rc.2 | `uiSession.sessionStatus` 新服务 + 新哈希/令牌兼容 |
| 1.3.3 | 0.2.2-rc.5 | 拖动卡顿修复（rAF + transform） |
| 1.3.2 | 0.2.2-rc.5 | 非工作状态大窗口移出视口；标题“银狼工作中” |
| 1.3.1 | 0.2.2-rc.5 | `uiSession` 注入与提问步骤事件兜底 |
| 1.3.0 | 0.2.2-rc.5 | 提问/计划确认时收起小窗口并显示提示 |
| 1.2.9 | 0.2.2-rc.5 | 图标防误拖、小窗口上限设置（1–40） |
| 1.2.8 | 0.2.2-rc.5 | 骇入窗口拖动与点击小窗口关闭 |
| 1.2.7 | 0.2.2-rc.5 | 修复小窗口被压成方形 |
| 1.2.6 | 0.2.2-rc.5 | 删除 `N/18` 计数，活动行字号锁定 10px |
| 1.2.5 | 0.2.2-rc.5 | 空闲时扫描、移除壁纸叠层、修复多余花括号 |
| 1.2.4 | 0.2.2-rc.5 | 去除壁纸滤镜/常驻合成层，减少流式期间布局读取 |
| 1.2.0～1.2.3 | 0.2.2-rc.5 | 骇入窗口首发、拖动与进度条迭代、性能与 boot guard |
| 1.1.4～1.1.11 | 0.2.2-rc.5 | 上下文侧栏深色兜底、设置页/卡片/标签/文档预览等视觉修复 |
| 1.1.3 | 0.2.2-rc.3 | 适配新版哈希、浅色外观统一深色、菜单实色化 |
| 1.1.2 | 0.2.2-rc.1 | 设置窗口/portal 皮肤化与包文档 |
| 1.1.0～1.1.1 | 0.2.1-rc.5 | 内置多皮肤管理器、移除旧 `dsh-skin-manager` 依赖、修复 client import |
## 2.1.1 — 2026-12-28

### 修复

- 移除输入框（`[data-composer-card]` 内的 `[contenteditable="true"]` / `textarea`）在聚焦/选中时额外绘制的 `inset 0 -2px 0 var(--sw-cyan-500)` 底部青线：`:focus` 与 `:focus-visible` 均显式 `outline: none` + `box-shadow: none`，常规与聚焦态外观一致；聚焦提示仅保留卡片边框 `:focus-within::before` 的蓝色高亮。
- 版本号从 2.1.0 升至 2.1.1（`package.json` / `lib/client.js` / `skin.css` 头 / 文档 / 测试）：样式与壁纸 URL 带 `?v=` 时使用 `Cache-Control: immutable` 长缓存，递增版本号可保证新样式 URL 刷新，不会命中旧 2.1.0 缓存。

## 2.1.0 — 2026-12-28

### 新功能

- **银狼 · 主题调校**（设置 → 皮肤，写入 `dsh.skin-settings.v1` 的 `silver-wolf` 切片，即时生效）：强调色 `accent` = `silver`（银蓝，默认）/ `matrix`（骇客绿）/ `crimson`（绯红警报），默认时移除 body `data-sw-accent`，其余写入 `matrix`/`crimson`；动效 `motion` = `full`（默认）/ `lite`（保留扫描线装饰与静态进度条，停用按钮闪烁与骇入动画）/ `off`（全部静止），写入 body `data-sw-motion`；壁纸 `wallpaperEnabled`（默认 true）、`wallpaperOpacity`（6–60，默认 19，映射 body `--sw-wallpaper-opacity`）、`wallpaperPosition` = `top`/`center`/`bottom`（映射 body `--sw-wallpaper-top`）；骇入窗口 `hackEnabled`（默认 true）、`hackMaxWindows`（1–40，默认 18，滑杆 + 数字框，数字框失焦/Enter 提交、非法或空值恢复上次合法值）；「清空小窗口」按钮派发 `CustomEvent('dsh:silver-wolf-command', { detail: { command: 'hack-clear' } })`。
- **工具调用三态小窗**：`tool/call` 按 `callId` 弹出 `running`（运行中…）；`tool/result` 按 `message.toolCallId`（回退 `data.callId`/`data.source.callId`）与 `message.isError`/`data.error` 切换为 `done`（已完成√）或 `error`（失败×）；运行中小窗最多同时 3 个，第 4 个到来时最早运行的自动转 `done`；`turn/end` 结算所有 running 为 `done`；无 `callId` 的调用 1.4 秒后自动 `done`；未配对的结果不会让窗口卡死。小窗使用 18 个预设槽位循环，宽度 `min(300px, 68vw)`，按视口像素级 clamp；同时在场上限仍由 `hackMaxWindows` 控制并按先进先出移除。
- **交互调整**：骇入根层 `.swh-root` 与小窗正文 `pointer-events: none`，装饰层 `aria-hidden="true"`；大窗口整体与小窗标题栏可拖动，点击小窗标题栏在非 running 时关闭；小窗关闭按钮 24×24、`tabindex=-1`；拖动改为 rAF + `translate3d`，开始/结束各读一次布局；大窗口每次进入工作状态重置计时并回到中央，非工作状态移出视口；活动行显示最近事件，思考文本取尾部 60 字符，截断 64 字符；绑定会话时记录最新 `seq`，不再重放历史工具调用。
- **提问联动**：优先读取 `uiSession:sessionStatus` 的 `pendingInteraction`（`question`/`plan-review`/无 kind），事件兜底；提问时清空并暂停新小窗；回答或会话恢复后自动清除提示。
- **设置页改进**：加载/错误/空态区分 + 重试按钮；错误 `role=alert`、通知 `role=status`；预览弹窗 Esc 关闭、`aria-modal`/`aria-labelledby`、自动聚焦关闭按钮、图片加载失败回退；预览/使用/卸载按钮带 `aria-label`；数字输入草稿提交；卸载确认 5 秒有效；导入/卸载/切换后刷新列表；卡片缩略图失败回退首字；`active` 由 Host 计算并回写 `localStorage` 缓存。
- **皮肤管理/安全**：Host 将 `active` 原子持久化到 `<profile>/silver-wolf-manager-state.json`（临时文件 + rename，响应含 `persisted`），`localStorage` 仅作缓存；`/api/skin-manager/list` 返回 `{ managerPackage, managerAvailable, active, skins }`，每条皮肤含 `idConflict`、`error`；`activate` 返回 `{ active, changed, restartRequired, restartReason, persisted }`，支持 `{ active, package }`（`package` 优先，重复 id 未指定 package 返回 409），顺序为先启用目标再禁用其它，失败按相反顺序回滚；`uninstall` 接受 `{ id, package }`，删除失败恢复启用，卸载当前皮肤后持久化 `active='official'`；写操作经 Promise 队列串行化；`import` 校验 `realpath`、目录存在、合法包名、`skin.json` 为对象、`dsh.bundle.patch` 为非空字符串且文件存在、禁止管理器自身；错误码映射中文（含 `operation-error` 的 diagnostic），HTTP 400/403/404/405/409/413/415/503（另有 500/502）语义化；管理路由仅 owner peer，Origin 同源校验含协议与 Host；预览按 `package` 直读、realpath 防逃逸、8 MiB 上限、ETag/304、`private, max-age=60`；资产路由 `?v=` → `public, max-age=31536000, immutable`，未带 `v` → `no-cache`，畸形 URI 400；list 扫描 2 秒缓存、预览 3 秒缓存。
- **资产格式**：壁纸改为 `assets/silver-wolf-chat.webp`（1160×1080，107 KB）替换 PNG；预览改为 `preview/dark.webp`（1676×993，237 KB）与 `preview/hack-windows.webp`（1920×1080，193 KB）；`package.json.files` 显式列出 webp、徽章、图标与 hack 目录，`assets/original/*` 与旧 PNG 仅留仓库存档，不进 npm 包；`skin.json` 的 `assets` 只保留 `wallpaper`/`badge`/`pluginIcon`，`preview.dark` 指向 webp，`modes` 改为 `["dark"]`。

### 修复

- 修正焦点环为品牌蓝 `--sw-blue-500`（`--dsw-focus-ring-color` 1.5px），粉红仅用于停止按钮、活动标记、选中标签下划线、当前会话条、设置导航高亮与提问提示；可聚焦阅读区保留 inset 蓝环，composer 编辑器聚焦额外显示 inset 青色下划线。
- 修正壁纸首屏/对话态位置与不透明度公式：默认 0.19，hero 使用 `calc(var(--sw-wallpaper-top) - 3%)` 与 `min(0.75, 0.19 * 1.7)`；滚动条只使用 `::-webkit-scrollbar-thumb`，不再设置会被 Chromium 用来丢弃 webkit 样式的 `scrollbar-color`。
- 修复小窗卡在 running、无 callId 永不结束、状态/失败样式不更新、拖动/点击误关、图标被原生拖拽、提示文案不显示、历史事件重放等问题；小窗改硬边像素阴影与错误色。
- 修复头像 pin 只检查一次导致永久漏检、flicker 节点断开后仍被保留、预览图加载失败无回退、卸载确认无过期、导入/卸载/切换后列表不刷新、卸载失败不恢复启用、切换失败中途留下无皮肤状态等问题。
- 修复旧版“3 个位置槽位”与实际实现不符：明确为 18 个位置槽位 + `hackMaxWindows` 数量上限 + 运行中最多 3 个三条独立规则。

### 性能

- 共享单一 DOM MutationObserver hub（260ms 节流 + `requestIdleCallback` 兜底），替代多个 body 级 observer 与 idle 循环；页面隐藏时跳过扫描。
- flicker 改为单一调度器、每按钮独立随机 5–60 秒、最多跟踪 300 个按钮、断开节点立即清理；`lite`/`off` 档与 `prefers-reduced-motion` 下不运行。
- 头像 pin 仅作用于侧栏/设置/对话框作用域，不再永久漏检；Windows caption 样式改为有限重试；壁纸按需挂载，关闭后移除；增量消费事件尾部，不再全量遍历历史。
- Host 增加 list 扫描 2 秒缓存、预览 3 秒缓存、字节/ETag 缓存与变更后失效；资产带版本参数可长期 immutable 缓存。

### 无障碍

- 设置页加载/错误/空态语义化与重试；错误 `role=alert`、通知 `role=status` + `aria-live=polite`；预览对话框 Esc 关闭、`aria-labelledby`、自动聚焦关闭按钮、加载失败提示 `role=alert`；按钮补 `aria-label`；分段控件使用 `aria-pressed` 与 `aria-describedby`；卸载确认 5 秒时限。
- 新增 `prefers-reduced-motion: reduce` 完整覆盖与显式 `data-sw-motion` 三档；新增 `@media (forced-colors: active)` 基础支持（系统 Highlight 焦点/选中态，隐藏壁纸与骇入装饰层）。

### 兼容

- 适配 **DSH Desktop 0.4.0-rc.1**：`package.json` 增加 `engines.dsh: "^0.4.0-rc.1"`，`skin.json` 的 `dshCompatibility` 更新为 `0.4.0rc1`、`modes` 仅 `["dark"]`；`exports.inject` 增加 `'uiSession:sessionStatus'`；提问状态优先读取该服务。
- CSS 选择器按 0.4.0 清理：移除 `BynINW_*`、`Dc7zOa_*`、`_2H3hWW_*`、`j_8BDW_*`、`P2izSq_*`、`mAtvLq_*`、`wCInkW_*`、`NYOO6G_*`、`ET65mq_root`、`RlGAzG_add` 等死哈希；新增 `.AnXs9G_panel`（非对称切角）、`[data-code-viewer]`、`.V7pFBG_pageBar:is([data-plugin-bar], [data-natural])::before`、`GRgSLq_primary` 发送/停止（`:has(svg > rect)`）以及无尾下划线的 `_primary`/`_outline` 选择器；三套强调色覆盖 CSS 变量与骇入层调色。
- 管理 API 变更（详见 README「管理器 API 与实现边界」与 INSTALL）：owner peer 限制、同源含协议、JSON 对象校验、64 KiB 限制、错误状态码语义化、Host 持久化 `active`、`idConflict`/`error`/`managerAvailable`/`persisted` 字段、`activate`/`uninstall` 支持 `package`。

### 文档

- README、INSTALL、SELECTORS、CHANGELOG、ASSETS 全部按 2.1.0 实现重写/校订；版本基准改为 0.4.0-rc.1，移除过时的 3 槽位、旧 API 字段、旧哈希与死链说明；`screenshots.json` 改为指向 webp 预览；`ASSETS.md` 记录新 webp 尺寸/体积、仓库存档边界、徽章同哈希与 SVG 内嵌 PNG 事实；统一许可口径为“代码与文档 MIT；角色/截图/图像素材权利归原作者，不在 MIT 内”。

### 测试

- 仓库新增 `tests/`（不在 `package.json.files` 白名单内，不随 npm 包发布）：Host 路由/管理 API/安全/持久化/缓存测试与静态契约测试，只依赖 Node 内置模块；运行方式见 `tests/README.md`：在仓库根目录执行 `node --test tests/*.test.mjs`。

## 2.0.3 — 2026-12-19

- 适配 **DSH Desktop 0.3.0-rc.4**；`skin.json` 兼容性更新为 `0.3.0rc4`。
- 0.3.0-rc.4 的界面类名与皮肤依赖的组件/服务接口未变化；同步兼容声明并重新打包，保留 0.2.x、0.3.0-rc.2/rc.3 的选择器与服务回退。
- 修复 DSH 升级时 profile 内本地依赖安装中断（pnpm EPERM）导致的皮肤包文件缺失：重新安装完整包并同步 profile 依赖与锁文件。
- 全面扩写文档：README 增加功能/管理器/骇入窗口/数据键/安装/限制说明，INSTALL 增加完整安装验证、升级恢复与故障排查表，SELECTORS 增加 0.3.0 选择器/令牌/审计流程，ASSETS 写明素材范围与 MIT 边界，CHANGELOG 增加阅读说明与版本兼容速查。

## 2.0.2 — 2026-12-17

- 适配 **DSH Desktop 0.3.0-rc.3**；`skin.json` 兼容性更新为 `0.3.0rc3`。
- 0.3.0-rc.3 的审批倒计时（`rejectCountdown`）与提问自动拒绝/倒计时状态沿用现有皮肤选择器；补充 `wnLwla_waitStatus` 状态文字样式，保持蓝紫配色和等宽数字。
- 保留 0.2.x 与 0.3.0-rc.2 的旧选择器、服务回退和兼容声明（旧版本未逐个实机验证）。

## 2.0.1 — 2026-12-14

- 完善 2.0.0 文档：README 增加「银狼骇入窗口」功能介绍、INSTALL 更新安装验证与排查说明、SELECTORS 更新 0.3.0 选择器基准和规则说明。
- 新增预览图 `preview/hack-windows.png`，展示大窗口与多个已完成小窗口效果；README 与 `screenshots.json` 已引用。

## 2.0.0 — 2026-12-14

首个面向 **DSH Desktop 0.3.0-rc.2** 的正式版本，汇总 1.1.x 之后的界面、适配与骇入窗口改进。

### 银狼骇入窗口

- **大窗口**：进入工作状态时显示在桌面中央，实时显示「工作时间」计时、单块流动进度与底部当前活动行；支持拖动并限制在屏幕内；非工作状态移出视口，重新进入工作时回到中央。
- **小窗口**：每次工具调用弹出小窗口，显示调用名称与绿色「已完成√」，图标居中；支持拖动、右上角关闭按钮和点击窗口关闭；可在「设置 → 皮肤 → 银狼 · 骇入小窗口」设置同时出现上限（1–40，默认 18，修改即时生效）。
- **提问步骤联动**：DSH 进入 `ask_user_question` / 计划确认时关闭并暂停所有小窗口，大窗口显示「问你点事，回答我就行」；回答后恢复。
- 修复运行命令时拖动卡顿（rAF + transform + 缓存布局）、小窗口形状异常、图标被误拖出页面等问题。

### 界面与适配

- 适配 DSH 0.3.0-rc.2 的新界面哈希与语义令牌，同时保留 0.2.1-rc.5、0.2.2-rc.1/rc.3/rc.5 的旧选择器与服务回退（旧版未逐个实机验证）。
- 提问步骤检测支持 0.3.0 的 `uiSession.sessionStatus` 服务与旧版属性回退。
- 修复 0.3.0 中设置页选项、侧栏、会话面板与 Windows 顶部菜单按钮未皮肤化的问题。
- 修复插件管理页顶部粘性标题区缺少像素网格的问题。
- 壁纸按聊天区宽度自适应缩放；移除了手动宽度滑杆。
- 内置多皮肤管理器：列表、预览、切换、恢复官方、导入、卸载。

## 1.3.6 — 2026-12-14

- 修复 DSH 0.3.0 插件管理页顶部粘性标题区缺少像素网格的问题：为该标题遮罩层补上与原画布一致的 4px 网格，同时保留遮罩内容时的实色底。

## 1.3.5 — 2026-12-14

- 修复 0.3.0 中部分区域仍显示官方灰黑色：皮肤语义令牌选择器提升为 `html body[data-dsh-silver-wolf]`，高于官方 `body[data-ds-dark-theme]`，不再受样式加载顺序影响。
- 同步修复 0.3.0 新侧栏「新会话」按钮、侧栏面板项、设置页通用选项（外观卡片/下拉框/输入框/开关）与右侧「环境」会话面板的皮肤配色。
- Windows 顶部「应用/编辑」菜单按钮位于 preload 创建的 shadow root 内，新增注入样式将按钮改为直角并使用皮肤悬停/聚焦配色（系统菜单弹层本身仍由系统绘制）。


## 1.3.4 — 2026-12-14

- 适配 **DSH Desktop 0.3.0-rc.2**：`skin.json` 兼容性更新为 `0.3.0rc2`。
- 提问步骤检测同时支持 DSH 0.3.0 新增的 `uiSession.sessionStatus` 服务，并保留 0.2.x 的 `uiSession.sessionStatus` 旧路径回退。
- 保留 0.2.1-rc.5 / 0.2.2-rc.1 / rc.3 / rc.5 的旧 CSS module 哈希选择器，作为旧版本兼容兜底。
- 补充 0.3.0 新语义令牌（文档预览、卡片、悬浮卡、文件 diff、JSON 树等）与审批/提问面板的皮肤样式。

## 1.3.3 — 2026-12-14

- 修复运行命令/流式输出时拖动窗口卡顿：拖动改为按帧合并（rAF）、只在开始和结束读一次布局，移动过程只写 `transform: translate3d(...)`（合成器层），不再每次 `pointermove` 都 `getBoundingClientRect` 触发强制回流。
- 拖动期间暂停小窗口生成与爆闪（`state.dragging`），避免拖动时叠加 DOM 与动画开销；松手后恢复。

## 1.3.2 — 2026-12-14

- 大窗口在非工作状态下不再停靠在桌面中心：隐藏时整块面板移到视口下方并禁用指针事件，避免看不见的图标仍可被拖动；进入工作状态时瞬间回到桌面中心，离开工作状态时再次移出桌面。
- 左上角标题「银狼骇入进度」改为「银狼工作中」。

## 1.3.1 — 2026-12-14

- 修复「提问步骤」检测不触发：`uiSession` 改为在 `exports.inject` 里声明，并优先用 `ctx.get('uiSession')` 取服务（不再因为直接访问未注入属性被拦截而静默返回 `null`）。
- 增加事件兜底：即使状态服务不可用，看到 `tool/call` 为 `ask_user_question` 也会立刻关闭小窗口并显示「问你点事，回答我就行」；`tool/result` / `turn/end` / `user/message` 或新一轮 `turn/start` 时恢复。
- 同时修正 `turn/start` 事件名（之前只判断了 `turn-start`）。

## 1.3.0 — 2026-12-14

- 当 DSH 进入“让用户选择”的提问步骤（`ask_user_question` / plan-review 待回答）时：立即关闭全部小窗口并暂停再生成，大窗口在「工作时间」上方显示「问你点事，回答我就行」；回答后自动恢复。
- 状态来源为 `uiSession.sessionStatus` 的 `pendingInteraction`，仅在 `kind` 为 `question` / `plan-review` 时触发，普通审批不改变文案。

## 1.2.9 — 2026-12-14

- 修复拖动骇入窗口时把窗口图标（`<img>`）拖出页面的问题：图标禁用原生拖拽并让出指针事件，拖动事件统一交给窗口容器。
- 新增「设置 → 皮肤 → 银狼 · 骇入小窗口 → 小窗口上限」：1–40 可调，默认 18，修改即时生效（`dsh.skin-settings.v1` 的 `silver-wolf.hackMaxWindows`）。

## 1.2.8

- 大/小骇入窗口支持按住拖动，位置限制在视口内；小窗口右上角新增关闭按钮，点击小窗口本身也可关闭。

## 1.2.7

- 修复小窗口样式选择器重复前缀导致 `width/z-index/clip-path` 失效、小窗口被压成方形的问题；恢复 300px 长方形。

## 1.2.6 — 2026-12-13

- 大窗口右下角的 `N/18` 计数已删除（底部只保留活动行）。
- 活动行文本显式锁定 10px / 14px 行高，不再依赖父级继承，避免被其他规则覆盖。

## 1.2.5 — 2026-12-13

- 全页 DOM 扫描改到浏览器空闲时执行（`requestIdleCallback`，超时兜底）：
  头像角标、按钮闪烁、发送区偏移、壁纸挂载不再和流式渲染抢主线程。
- 去掉壁纸上的全尺寸 `mix-blend-mode: multiply` 扫描线叠层，避免每次重绘做一次
  ~1200px 的混合合成。
- 修复 `skin.css` 里一个多余的右花括号（1.2.3 改进度条时遗留），避免浏览器
  解析到该处后丢弃后续规则（活动行字号不生效的可能原因之一）。

## 1.2.4 — 2026-12-13

- 性能优化：移除壁纸层的全尺寸滤镜与常驻 `will-change`，改用 `contain: paint`
  （壁纸不再每次重绘都重新做色彩滤镜，也少一个常驻合成层）。
- 壁纸挂载在已挂载后直接跳过，不再每个 DOM 变更都跑一次 rAF + querySelector。
- 头像角标、按钮闪烁、发送区偏移三处全页扫描的防抖从 160 ms 放宽到 600/600/400 ms，
  并跳过已处理节点；页面隐藏时不做扫描，减少流式输出期间的布局读取与样式写入。
- 「银狼骇入」活动字幕改为最多 ~8 次/秒的重绘节流（流式思考不再每块都写一次 DOM）；
  小窗口爆发间隔 550 → 900 ms、单次最多 2 个，降低弹窗与动画开销。

## 1.2.3 — 2026-12-13

- 浮层只在会话真正运行时出现：对话完成、或切到没有在跑的对话后自动收起（连带清空小窗口）。
- 大窗口改为画面正中；小窗口层级高于大窗口，不再被大窗口遮挡。
- 大窗口去掉百分比进度条，改为单条长方形数据流：同一时间只有一条，上下紧贴进度条内框，
  从左匀速走到右边后消失并循环；标签「棘手程度」改为「工作时间」，数字改为本次运行的已用时间
  （mm:ss / h:mm:ss 每秒刷新）。
- 小窗口去掉进度条与说明行，图标居中，右上角百分比改为绿色「已完成√」。

## 1.2.2 — 2026-12-13

- 减少启动白闪：客户端在 `skin.css` 下载完成前先注入深色画布兜底，不再先露出 DSH 官方浅色底。
- 降低流式输出卡顿：「银狼骇入」浮层改为从事件列表尾部增量消费（新增事件代价 O(新增)，
  不再每次全量遍历历史）；未出现用户消息前不生成弹窗；按钮闪烁、头像框、发送区偏移的
  DOM 扫描改为 160 ms 防抖，减少每个流式帧的查询与布局读取。
- Host 静态资源（样式、壁纸、图标）读入内存缓存，重复页面加载不再反复读磁盘。

## 1.2.1 — 2026-12-13

- 修复「银狼骇入」浮层不生效：客户端在 `exports.inject` 中声明 `sessions`，并在取服务时做防御，
  避免 `Cannot get property "sessions" without inject` 导致 `conversation.session.header.utilities` slot 崩溃。

## 1.2.0 — 2026-12-06

- 新增「银狼骇入」浮层：附着在皮肤上的全屏装饰层（`pointer-events: none`，不遮挡聊天），
  中央主面板显示骇入进度与当前任务行，四周按思考 / 工具调用事件弹出叠层小窗口，最多 18 个、
  先进先出回收。
- 主面板百分比取自助手消息的真实缓存命中率：`100% − cacheRead / (uncached + cacheRead + cacheWrite)`；
  标签沿用需求里的「棘手程度」。
- 小窗口的标题、进度条和线条全部用 CSS 绘制，素材只使用 `assets/hack/` 下的两枚银狼图标。
- 浮层只在银狼皮肤激活时挂载，切换官方外观或其他皮肤会自动卸载，不影响皮肤管理器。

## 1.1.11 — 2026-11-21

- 选中标签的底边恢复为与其余三边一致的 1px，取消 3px 内阴影下划线；选中状态只靠
  蓝色边框、亮一档的底色和文字颜色区分，底边不再明显变粗。

## 1.1.10 — 2026-11-21

- 选中的文件标签底边加粗到 3px（其余三边保持 1px），用内阴影绘制，不改变标签高度、
  不引起标签栏位移。

## 1.1.9 — 2026-11-21

- 文件选择标签栏：未选中的标签也显示 1px 边框（`--sw-line-700`）+ 实色底；
  选中的标签更亮（`--sw-panel-800` 底、`--sw-blue-500` 边框和 2px 下划线、文字 `--sw-text-100`）。

## 1.1.8 — 2026-11-21

- 聚焦框彻底改为蓝紫并去掉双层 box-shadow；文本编辑区不再被 `[contenteditable]` 规则套框。
- 文件/文档预览的 `[role="tabpanel"]` 与阅读区不再绘制聚焦描边，红框问题根治。
- 文件选择标签栏 `[role="tablist"]` / `[role="tab"]` 改用皮肤实色底和 1px 边框，
  选中的标签使用 `--sw-panel-850`，不再出现颜色不同步、没有边框的问题。

## 1.1.7 — 2026-11-21

- 文件/文档预览的阅读区不再绘制整块聚焦描边：DSH 的滚动容器获得焦点时会按
  `--dsw-focus-ring-color` 画 1px 环，之前是皮肤粉色，看起来像一圈红框；现在对
  `[data-document-preview]`、`[data-textpreview-*]`、`[data-code-preview]` 去掉该描边，
  输入框/下拉/按钮的焦点环保持不变（已改为蓝紫）。

## 1.1.6 — 2026-11-21

- 修复聊天行内代码（inline code）文字不可见：`--dsw-alias-markdown-inline-code` 是行内代码
  的**背景色**，之前误设为浅色 `#b9c8ff`，导致浅色文字在浅色底上消失；改为深蓝紫
  `#1a2440`，文字恢复可读。
- 聚焦环从粉红 `--sw-pink-500` 改为品牌蓝紫 `--sw-blue-500`，输入框/下拉聚焦不再出现红框。
- 内置皮肤管理器页面改为跟随 DSH 主题 token：圆角改用 `--dsw-radius-*`，按钮/卡片/缩略图/
  弹层背景改用 `--dsw-alias-bg-layer-*`，强调色在官方外观下使用 `--dsw-alias-brand-primary`；
  仅当银狼皮肤开启时才使用粉/青强调色与直角。官方外观下设置页不再残留皮肤风格。
- 修正管理器样式里错误的 token 名（`--dsw-alias-bg-l1/l2` → `--dsw-alias-bg-layer-1/2`）。

## 1.1.5 — 2026-11-19

- 银狼壁纸改为随聊天区/窗口宽度自适应放大，移除固定 760 px 宽度和 640–920 px 上限。
- 移除内置管理器里的“壁纸宽度”滑杆，以及 `dsh:skin-customization-*` 宽度设置、
  `dsh.skin-settings.v1` 读写和 `--sw-wallpaper-width` 变量。
- 管理器页仍保留皮肤列表、预览、切换、恢复官方、导入和卸载。

## 1.1.4 — 2026-11-19

- 适配 **DSH Desktop 0.2.2-rc.5**：`skin.json` 兼容性更新为 `0.2.2rc5`。
- 修复浅色外观下外部插件（如 `dsh-context`/上下文）侧栏仍使用浅色 token 的问题：
  皮肤激活时在 `body` 上强制保留 `data-ds-dark-theme`，DSH 移除时自动补回；
  皮肤停用时恢复进入前的状态；另为 `.lc-root`/`.lc-card` 等上下文面板类加了
  深色兜底规则，避免第三方样式覆盖或插件延迟加载时闪白。
- 文档补充已知限制：顶部“应用/编辑”的原生菜单弹层、启动登录/欢迎窗口不在
  皮肤插件作用域内；未做宿主级侵入修改。

## 1.1.3 — 2026-11-16

- 适配 **DSH Desktop 0.2.2-rc.3**：`skin.json` 兼容性更新为 `0.2.2rc3`。
- 浅色外观强制使用与深色外观相同的蓝紫深色皮肤；移除旧版浅色中性色覆盖，
  并设置 `color-scheme: dark`。
- 修复选择模型等弹出菜单的半透明问题：在 body 级覆盖
  `--dsw-menu-surface-fill`，并将菜单/对话框实色规则移出旧 frame 作用域；
  同时移除 backdrop blur。
- 左上角“应用”菜单仍是 Electron 原生系统菜单，圆角由 Windows 绘制，皮肤 CSS
  无法修改。

## 1.1.2 — 2026-11-16

- 适配 **DSH Desktop 0.2.2-rc.1**：`skin.json` 兼容性更新为 `0.2.2rc1`。
- 设置页/portal 改用 `body[data-dsh-silver-wolf]` 作用域的皮肤 token，并补充
  `[data-shortcut-modal="settings"]` / `AnXs9G_*` 直角化样式；设置页不再保持
  官方灰底和圆角。
- 新增 npm 发布文档、README 徽章/安装方式/素材授权说明。
- 明确记录：左上角“应用”菜单是 Electron 原生菜单，皮肤 CSS 无法修改其系统圆角。

## 1.1.1 — 2026-11-03

- 修复 `dsh.client.inject` 清单：移除不存在的包引用，改为空数组；客户端所需服务
  通过 `exports.inject = ['slots', 'uiWorkspace']` 获取。
- 修复客户端 import 失败导致整个 web boot 失败、设置入口不出现的问题。
- 保留内置多皮肤管理器页面和 1.1.0 的功能。

## 1.1.0 — 2026-11-03

- 内置多皮肤管理器：设置 → 皮肤 支持列表、预览、切换、恢复官方、导入本地皮肤、
  卸载，以及银狼壁纸宽度 640–920 px。
- 移除对外部 `dsh-skin-manager` 的依赖；bundle patch 只保留
  `ui-skin-silver-wolf` 一行。
- 皮肤视觉层与管理器页面解耦：切到官方或其他皮肤时，管理器页面仍然保留。
- 新增 host 端 `/api/skin-manager/*` 路由、同源校验和 PluginManager 变更结果映射。
