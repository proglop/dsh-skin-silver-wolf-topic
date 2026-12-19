# 银狼 · 像素骇入

[![npm version](https://img.shields.io/npm/v/dsh-skin-silver-wolf-topic.svg)](https://www.npmjs.com/package/dsh-skin-silver-wolf-topic)
[![license](https://img.shields.io/npm/l/dsh-skin-silver-wolf-topic.svg)](https://github.com/proglop/dsh-skin-silver-wolf-topic/blob/main/LICENSE)
[![DSH](https://img.shields.io/badge/DSH-0.3.0--rc.4-4c5cff.svg)](https://github.com/deepseek-ai)

面向 **DeepSeek Harness Desktop** 的深色像素皮肤：蓝紫底、4px 像素网格、实心面板、直角 UI、聊天区中央银狼装饰，并**内置多皮肤管理器**。它不依赖旧的 `dsh-skin-manager` 插件，安装一个包即可同时获得视觉皮肤和「设置 → 皮肤」管理页。

A dark-only, blue-violet pixel skin for DSH Desktop with a built-in multi-skin manager. It ships its own **Settings → 皮肤** page and does **not** depend on the legacy `dsh-skin-manager` package.

当前版本：**2.0.3**（适配 DSH Desktop **0.3.0-rc.4**）。源码与发布包版本号以 `package.json`、`skin.json`、`lib/client.js` 和 `CHANGELOG.md` 为准。

![银狼 · 像素骇入预览](https://raw.githubusercontent.com/proglop/dsh-skin-silver-wolf-topic/main/preview/dark.png)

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
| 视觉皮肤 | 蓝紫深黑画布、4px 像素格栅、两处霓虹渐变、实心面板、直角 UI |
| 壁纸 | 聊天区中央银狼装饰，随侧栏收展平移，随聊天区/窗口宽度自适应缩放；没有手动宽度滑杆 |
| 多皮肤管理器 | 设置 → 皮肤：列表、预览、切换、恢复官方、导入本地皮肤、卸载 |
| 浅色兜底 | DSH 切到浅色外观时仍使用同一套深色皮肤；主界面设置页和 portal 共用皮肤 token |
| 骇入窗口 | 工作状态大窗口（工作时间、流动进度、活动行）+ 工具调用小窗口（已完成状态、可拖动、可关闭） |
| 提问联动 | 进入 `ask_user_question` / 计划确认步骤时关闭小窗口并显示回答提示，回答后恢复 |
| 窗口上限 | 设置 → 皮肤 → 银狼 · 骇入小窗口：1–40，默认 18，修改即时生效 |
| 站点安全 | Host 路由做同源校验、64 KiB 请求体限制、预览相对路径校验；管理器不能卸载自身所在包 |
| 依赖 | 无外部字体、无外部管理器依赖；bundle patch 只插入一行 `ui-skin-silver-wolf` |

## 视觉主题

- **配色**：深黑蓝紫底，主色为蓝色与紫色，粉红只用于停止按钮、焦点环、活动标记等强调位置；不引入外部字体。
- **像素结构**：4px 像素点阵/细格栅画在稳定的 body 画布和输入器内层；设置页、弹出菜单、tooltip、审批/问题卡片、文档预览等使用实心底与硬边投影，不使用毛玻璃。
- **直角兜底**：全局 `border-radius: 0 !important` + `corner-shape: square`，同时把 `--dsw-radius-*` 和 `--dsw-corner-shape` token 设为直角；SVG 图标内部圆形路径不在 CSS 圆角控制范围内。
- **token 作用域**：皮肤语义 token 挂在 `html body[data-dsh-silver-wolf]`，优先级高于官方 `body[data-ds-dark-theme]`，因此设置窗口、portal 和 0.3.0 新组件也能继承皮肤色，而不受样式加载顺序影响。
- **浅色外观**：皮肤激活时会强制 `data-ds-dark-theme`，并在 body 上维护 `data-dsh-silver-wolf`；主界面、设置页、外部插件侧栏（如 `dsh-context`）都按深色皮肤显示。
- **壁纸**：`silver-wolf-chat.png` 作为 `.sw-wallpaper-frame` 插入 `[data-conversation-content]`，按 `min(96%, 1200px, 92vh*1.074)` 自适应；首屏 hero 与对话 active 两种状态有不同位置和不透明度。
- **银狼部件**：品牌行 `SW // VIP` 徽章、方形头像框、小像素头像徽章；品牌行徽章在窄侧栏下隐藏，避免挤压侧栏开关。
- **动效**：发送/停止按钮有像素扫描线与随机闪烁；遵守 `prefers-reduced-motion`，并避免对整幅壁纸做持续重滤镜。
- **设置页/portal**：设置窗口、弹出菜单、对话框、tooltip、分隔线、控件与卡片共用一套实心规则；不重写第三方插件的硬编码颜色。

## 内置多皮肤管理器

管理器由本包自带，入口为 **设置 → 皮肤**（`settings.section` 的 `id=skins`、`order=20`）；它不依赖外部 `dsh-skin-manager`。

### 页面能力

- **列表**：扫描当前 profile 的 `node_modules`（含 scoped 包与链接目录），读取带 `skin.json` 的皮肤包，并与 `pluginManager.listBundles()` 的已安装/启用状态合并。
- **预览**：通过 Host 路由提供 `skin.json` 中声明的预览图，限制在皮肤包内的相对路径。
- **切换**：启用目标皮肤 bundle，同时保持宿主管理器包启用，并关闭其他受管皮肤 bundle。切换到 `official` 时关闭所有非管理器皮肤。
- **恢复官方外观**：隐藏银狼视觉层与骇入窗口，但管理器页面仍然保留，方便再次启用。
- **导入本地皮肤**：使用目录选择器选择绝对目录；目录必须含 `package.json`、`skin.json`，且 `package.json` 必须声明 `dsh.bundle.patch`；随后调用 `pluginManager.installBundle(directory, { enabled: false })`，导入不会抢占当前外观。
- **卸载皮肤**：先关闭启用状态再调用 `removeBundle`；不允许卸载管理器自身所在包。
- **加载后的重启提示**：切换、导入或卸载返回 `restartRequired` / `stop-profile` 时页面给出重启说明；只刷新界面不一定能加载新 bundle。

### 管理器 API 与实现边界

Host 端（`lib/index.js`）暴露：

| 方法与路径 | 作用 |
|---|---|
| `GET /api/skin-manager/list` | 返回管理器包名和皮肤元数据、启用状态、预览 URL |
| `GET /api/skin-manager/preview?package=<包名>` | 返回皮肤声明的预览图片（只允许包内相对路径） |
| `POST /api/skin-manager/activate` | 请求体 `{ active }`；`active` 为皮肤 id 或 `official` |
| `POST /api/skin-manager/import` | 请求体 `{ path }`；绝对本地皮肤目录 |
| `POST /api/skin-manager/uninstall` | 请求体 `{ id }`；不能卸载管理器自身 |

路由只允许本机同源请求；JSON 请求体上限 64 KiB；错误统一返回 JSON `{ error }`。资产路由 `/skin-assets/silver-wolf/` 提供皮肤自身样式、图像和骇入窗口素材。客户端通过 `exports.inject = ['slots', 'uiWorkspace', 'sessions', 'uiSession']` 声明依赖，并通过 `settings.section` 注册设置页。

> 管理器本体始终作为宿主包保持启用；「恢复官方」或切换到其他皮肤时，只是跳过/关闭皮肤视觉层，管理器页面不会消失。

## 银狼骇入窗口

![银狼骇入窗口：大窗口与多个小窗口](https://raw.githubusercontent.com/proglop/dsh-skin-silver-wolf-topic/main/preview/hack-windows.png)

*银狼骇入窗口效果：中央为「银狼工作中」大窗口，周围为工具调用产生的已完成小窗口。*

- **大窗口**：DSH 进入工作状态时回到桌面中央，标题为「银狼工作中」，显示「工作时间」计时、单块流动进度条和底部当前活动行。可按住拖动，位置限制在视口内；非工作状态时整块移到视口下方并禁用指针事件，重新进入工作状态时回到中央。
- **小窗口**：每次工具调用会弹出一个小窗口，显示调用名称、绿色「已完成√」和居中的图标；支持拖动、右上角关闭按钮，以及点击小窗口本机关闭。小窗口有最多 3 个同时出现的位置槽位，超出后按先进先出移除。
- **提问步骤联动**：检测到 DSH 进入 `ask_user_question` 或计划确认步骤（pending interaction）时，立即关闭所有小窗口、暂停生成新小窗口，并在大窗口「工作时间」上方显示「问你点事，回答我就行」。用户回答后自动清除提示并恢复小窗口生成。
- **窗口上限**：可在「设置 → 皮肤 → 银狼 · 骇入小窗口」中调整同时出现的小窗口上限（1–40，默认 18），立即生效并保存到本地设置。
- **拖动实现**：拖动开始时读取一次位置和边界，移动过程只写 `transform: translate3d(...)` 并用 `requestAnimationFrame` 合并，松开时再写回 `left/top`；拖动期间暂停小窗口生成与闪烁，减少运行命令/流式输出时的卡顿。
- **不占用交互**：骇入层只作装饰，根层 `pointer-events: none`；只有大/小窗口本身接收指针事件。所有计时器、监听器和 DOM 都在插件卸载时清理。

## 环境要求

| 项目 | 要求 |
|---|---|
| DSH | **Desktop 0.3.0-rc.4** 为当前验证基准；保留 0.3.0-rc.2/rc.3、0.2.1-rc.5、0.2.2-rc.1/rc.3/rc.5 的选择器与服务兼容回退（旧版本未逐个实机启动验证） |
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

在插件安装入口选择本仓库最新的 tgz，例如 `dist/dsh-skin-silver-wolf-topic-2.0.3.tgz`，或解包后选择包含 `package.json` 的目录。安装后需要完全退出并重新打开 DSH。npm 发布包只包含 `package.json` 的 `files` 白名单；仓库里的 `dist/` 不在 npm 包内。

### 升级与卸载

- **升级**：在插件管理器里重新安装新版本或新 tgz，完全退出并重启 DSH。升级后确认 profile 的 `node_modules\dsh-skin-silver-wolf-topic` 目录仍有完整的 `package.json`、`lib/`、`assets/` 和 `skin.json`。
- **卸载**：先在 **设置 → 皮肤** 点击“恢复官方”关闭皮肤视觉层，再在插件管理器卸载本包。卸载后管理器页面随包一起消失；管理器生命周期与本包相同。
- **故障排查**：安装细节、版本核验、pnpm `EPERM` 导致升级后包文件缺失的恢复步骤见 [INSTALL.md](INSTALL.md)。

## 使用

1. 完全退出 DSH，再重新打开。
2. 进入 **设置 → 皮肤**。
3. 在皮肤列表中选择“银狼 · 像素骇入”，或导入其他本地皮肤包。
4. 点击“预览”查看效果；点击“恢复官方”关闭皮肤视觉层。
5. 银狼壁纸会随聊天区宽度自适应缩放，不再需要手动调整宽度。
6. 工作状态时，银狼骇入大窗口出现在桌面中央；工具调用时弹出已完成小窗口；进入提问步骤时自动收起小窗口并显示回答提示。
7. 在「设置 → 皮肤 → 银狼 · 骇入小窗口」中调整同时出现的小窗口上限（1–40，默认 18）。

切换皮肤或导入/卸载后，如果页面提示需要重启，请**完全退出 DSH** 再打开；单纯刷新界面不一定能让插件包变更生效。

## 本地数据与重置

皮肤只向浏览器 `localStorage` 写入少量 UI 偏好，不写入会话内容或远程服务：

| 键或事件 | 内容 | 说明 |
|---|---|---|
| `dsh.skin-manager.active.v1` | 当前激活的皮肤 id 字符串（默认 `silver-wolf`） | 设为 `official` 表示只关闭皮肤视觉层，管理器页面仍保留 |
| `dsh.skin-settings.v1` | JSON，形如 `{ "silver-wolf": { "hackMaxWindows": 18 } }` | 骇入小窗口上限，取值会被夹到 1–40 |
| `dsh:skin-setting-change` | `CustomEvent`，`detail` 为 `{ skinId: 'silver-wolf', key: 'hackMaxWindows', value }` | 设置变化时派发，供视觉层即时更新；不会跨窗口持久化 |

重置方法：在 **设置 → 皮肤** 恢复官方/重新选择银狼，或在浏览器/开发者工具中清除上述键后重新打开 DSH。管理器不会修改第三方插件文件。

## 兼容性与已知限制

- 选择器基准是 **DSH Desktop 0.3.0-rc.4**，并保留 0.2.x 与 0.3.0-rc.2/rc.3 的旧哈希类名、旧服务路径回退；旧版本没有逐个实际启动验证。CSS module 哈希类名可能随 DSH 升级变化，技术细节、规则来源和审计脚本见 [SELECTORS.md](SELECTORS.md)。
- 0.3.0-rc.4 的核心改动主要是版本/内部接口同步；本包已更新 `dshCompatibility` 并重新打包，保留所有旧选择器与服务回退。
- **左上角“应用 / 编辑”按钮**位于 Windows 标题栏的 preload shadow root 中，皮肤会注入样式将其改为直角与皮肤配色；**点击后弹出的系统菜单弹层**由 Windows 原生绘制，其圆角与样式无法由 CSS 修改。
- **Windows 原生标题栏、窗口圆角、内嵌浏览器/iframe/canvas 终端内容**不在皮肤作用域内。
- 本包不重写第三方插件；第三方插件的硬编码颜色和组件布局不受本皮肤控制。
- 预览图是真实桌面窗口截图，为隐私裁掉了底部无关组件；其版权状态见下节与 [ASSETS.md](ASSETS.md)。
- 安装后若 `node_modules\dsh-skin-silver-wolf-topic` 缺少 `package.json`/`lib`，通常不是主题样式问题，而是升级时 pnpm 在运行中的目录上遇到 `EPERM`；先按 INSTALL.md 的恢复步骤重装完整包，再重启 DSH。
- 修改源码后需要重新 `npm pack` 并重新安装到 profile；只改仓库文件不会自动同步到运行中的 profile。

## 开发与发布

包内容由 `package.json` 的 `files` 白名单控制（当前 22 个文件），开发仓库中 `.check/`、`vendor/` 和 `dist/` 不进入 npm tarball。发布前：

```sh
node --check lib/index.js
node --check lib/client.js
npm pack --dry-run          # 检查实际进入 tarball 的文件
npm pack --pack-destination ../dist
npm publish --access public
```

发布/升级前应同步更新：

1. `package.json` 的 `version`；
2. `lib/client.js` 顶部的 `VERSION`（与 `localStorage`/缓存版本保持一致）；
3. `skin.json` 的 `dshCompatibility`（例如 `0.3.0rc4`）；
4. `CHANGELOG.md`、`README.md`、`INSTALL.md`、`SELECTORS.md` 中的版本与兼容性说明；
5. 本地 tgz 的 SHA256 和 `dist/SHA256SUMS.txt`（如使用本地发布流程）。

开发测试与管理器模拟脚本位于仓库的 `.check/`（如 `test-manager-host.mjs`、`test-manager-multi.mjs`、`test-manager-client.mjs`），不随 npm 包分发。`npm publish` 需要 npm 账号登录和发布权限；本仓库文档不会自动执行推送或发布。

## 许可与素材权利

本仓库的**代码与文档**（`package.json`、`cordis.patch.yml`、`skin.json`、`skin.css`、`lib/`、`*.md`）采用 **MIT** 许可，详见 [LICENSE](https://github.com/proglop/dsh-skin-silver-wolf-topic/blob/main/LICENSE)。

`assets/` 下的银狼主题图片（`silver-wolf-chat.png`、`silver-wolf-badge.png`、`assets/icons/silver-wolf.png`、`assets/hack/` 下的骇入窗口图，以及 `assets/original/`）以及用于展示效果的 `preview/dark.png`、`preview/hack-windows.png`，**不包含在 MIT 许可中，不授予复制、分发或改编许可，保留所有权利**。这些文件来源于对官方素材的提取、裁剪或描改，不构成本仓库可再许可的原创作品。更完整的清单与权利说明见 [ASSETS.md](ASSETS.md)。

> **发布到 npm 前请注意**：公开 npm 包会一并公开分发上述素材和截图。若你没有公开分发这些角色素材的权利，请不要直接发布包含 `assets/`、`assets/original/` 和 `preview/` 的公开包，或改用私有 registry / 移除相关文件后再发布。本仓库只对代码和文档授予 MIT，不对角色 IP 或素材授予任何许可。

银狼（Silver Wolf）的角色名称、形象及相关知识产权归 **HoYoverse / miHoYo** 所有。本项目是粉丝作品，与 HoYoverse / miHoYo 及 DeepSeek 官方无隶属关系。

## 文件结构

<details>
<summary>点击展开</summary>

```text
dsh-skin-silver-wolf-topic/
├─ package.json
├─ cordis.patch.yml        # 唯一的 ui-skin-silver-wolf bundle 行
├─ skin.json               # 皮肤清单；包含 preview/dark.png
├─ skin.css                # 真实加载的皮肤样式
├─ lib/
│  ├─ index.js             # 资产路由 + 内置多皮肤管理 API
│  └─ client.js            # 皮肤视觉注入 + 设置页管理器 + 骇入窗口
├─ assets/
│  ├─ silver-wolf-chat.png
│  ├─ silver-wolf-badge.png
│  ├─ icons/silver-wolf.png
│  ├─ hack/                # 骇入窗口图标（main_window_logo.svg / child_window_logo.png）
│  └─ original/            # 来源存档
├─ preview/
│  ├─ dark.png             # 效果预览（含角色素材）
│  └─ hack-windows.png     # 骇入窗口效果预览
├─ screenshots.json
├─ README.md
├─ INSTALL.md
├─ SELECTORS.md
├─ CHANGELOG.md
├─ LICENSE
└─ ASSETS.md
```

</details>

安装说明：[INSTALL.md](INSTALL.md)  
选择器与审计：[SELECTORS.md](SELECTORS.md)  
变更历史：[CHANGELOG.md](CHANGELOG.md)  
素材权利：[ASSETS.md](ASSETS.md)
