# 选择器、令牌与兼容基准清单

本文件记录 `skin.css` 覆盖了 DSH Desktop 的哪些 DOM、哪些 CSS Modules 类名/属性、哪些稳定的数据属性和令牌，以及升级 DSH 后如何审计。它同时服务于维护者和排查“某个区域又变回官方样式”的用户。

**当前基准：DSH Desktop 0.4.0-rc.1（皮肤 2.1.1，`engines.dsh: ^0.4.0-rc.1`）。** 2.1.x 只按 0.4.0-rc.1 的构建产物校对选择器与 CSS Modules 类名；0.2.x / 0.3.x 的旧哈希回退已删除，不再支持。

## 0. 阅读须知与作用域

- 皮肤激活时由客户端在 `<body>` 上维护以下状态：
  - `data-dsh-silver-wolf`：视觉层总开关，`skin.css` 中几乎所有规则都以它开头，官方外观或其他皮肤激活时不会误命中。
  - `data-ds-dark-theme`：客户端持续强制保留，供仍按深色属性判断的第三方插件使用；官方外观时恢复原状。
  - `data-sw-accent`：强调色预设，**silver 缺省时不设置该属性**；`matrix` / `crimson` 时设为对应值。
  - `data-sw-motion`：动效档位，始终写入 `full` / `lite` / `off`；用户设置与系统 `prefers-reduced-motion` 的关系见第 9 节。
  - 行内样式 `--sw-wallpaper-opacity`（0.06–0.60）与 `--sw-wallpaper-top`（40% / 47% / 54%），由设置即时写入。
  - `data-sw-theme="dark"`：诊断用深色标记；激活期间根元素另写 `data-dsh-silver-wolf-active=<版本>`。
- **语义 token** 挂在 `html body[data-dsh-silver-wolf]`，高于官方 `body` / `body[data-ds-dark-theme]` 的特异性。注意 macOS 上官方 `html[data-platform='darwin'] body[data-ds-dark-theme]` 对 `--dsw-specific-menu` 等少量 token 的特异性更高，属于当前未覆盖的边界（见 1.2）。
- **哈希类名**（如 `mP3x-q_*`、`an3WzG_*`、`wtg9ga_*`、`AnXs9G_*`、`Zf6DNq_*`、`_3R73eq_*`、`JAd_rG_*`、`V7pFBG_*`、`GRgSLq_*`）由 Vite CSS Modules 生成，会随 DSH 构建变化。`skin.css` 里所有 `[class*="_..."]` / `[class*="..._..."]` 属性子串选择器，以及 `lib/client.js` 里的类名查询，均已在 **0.4.0-rc.1 安装包构建产物**中逐项 grep 校对；**升级 DSH 后必须重新 grep**。
- 稳定属性优先：`data-composer-card`、`data-composer-seat`、`data-conversation-content`、`data-content-phase`、`data-chat-flow-kind`、`data-tool`、`data-question-key`、`data-menu-material`、`data-document-preview`、`data-textpreview-*`、`data-code-viewer`、`data-shortcut-modal="settings"`、`data-slot="sidebar.settings"`、`role=*` 等。
- 样式加载顺序：`apply()` 先注入 `.swm-*` 管理器样式并注册 `settings.section`（`id=skins`、`order=20`），随后请求 Host `/api/skin-manager/list` 读取权威 active 状态。缓存键 `dsh.skin-manager.active.v1` 仅用于首屏防白屏与 Host 不可用时的回退：缓存为 `silver-wolf` 时先安装 boot guard；Host 确认 active 为 `silver-wolf`（或请求失败回退缓存）后才注入 `/skin-assets/silver-wolf/skin.css?v=2.1.1`，并在样式加载成功后启动视觉层。Host 判定为其它皮肤时移除 boot guard；样式加载失败则保持官方界面，管理器设置页仍然可用。
- `skin.css` 按编号组织：1 颜色层/强调色/令牌、2 全局圆角兜底与画布、3 实心面板/菜单、4 文本/链接/焦点/阅读区、5 Composer/输入/按钮、6 聊天行/卡片、7 银狼部件、8 壁纸、9 扫描线/闪烁、10 滚动条、11 减少动效与动效档、12 窄窗口、13 设置页、14 外部侧栏、15 骇入窗口、16 DSH 0.4 组件映射、17 强制颜色。

## 1. 颜色层、强调色、骇入调色与语义令牌

### 1.1 默认色板与强调色预设

默认色板（`body[data-dsh-silver-wolf]`，无论系统浅/深色一律使用深色画布）：

- 画布/面板：`--sw-base-950 #060812`、`--sw-base-900 #080b16`、`--sw-base-850 #0a0e1b`、`--sw-panel-900 #0c1120`、`--sw-panel-850 #0f1526`、`--sw-panel-800 #12182c`、`--sw-input-900 #090d19`。
- 线/文本：`--sw-line-700 #222b47`、`--sw-line-600 #2d395c`、`--sw-line-500 #3b4a76`；`--sw-text-100 #bfcaf5`、`--sw-text-200 #9aaad7`、`--sw-text-300 #92a1c9`、`--sw-text-400 #7e8cb0`。
- 强调：`--sw-blue-900/800/700/600/500/400` 为 `#1b2670 / #2636a8 / #3248d6 / #435cff / #5d79ff / #86a5ff`；`--sw-cyan-500/400` 为 `#62e6ff / #9af3ff`；`--sw-pink-500 #ff4f86`；`--sw-glow-blue rgb(93 121 255 / 48%)`、`--sw-glow-cyan rgb(98 230 255 / 42%)`。
- 其它：`--sw-composer-border #52689e`、`--sw-wallpaper-opacity 0.19`（默认基础不透明度）。

强调色预设（`skin.css` 第 1 节，`body[data-dsh-silver-wolf][data-sw-accent="..."]`）：

| 预设 | 设置值 / body 属性 | `--sw-blue-600`（主色） | `--sw-cyan-500`（次强调） | 说明 |
|---|---|---|---|---|
| 银蓝 silver | `accent: "silver"`，移除 `data-sw-accent` | `#435cff` | `#62e6ff` | 缺省蓝紫霓虹 |
| 骇客绿 matrix | `data-sw-accent="matrix"` | `#109c74` | `#7dffd9` | 终端绿主色 + 薄荷青；粉红不变 |
| 绯红 crimson | `data-sw-accent="crimson"` | `#c0234f` | `#ffcf66` | 绯红主色 + 琥珀强调；粉红不变 |

每个非 silver 预设都会覆盖同一组强调变量：`--sw-blue-900/800/700/600/500/400`、`--sw-cyan-500/400`、`--sw-glow-blue`、`--sw-glow-cyan`、`--sw-composer-border`，以及下面骇入调色中的 `--sw-hack-head-a/b/c`、`--sw-hack-win-head-a/b`、`--sw-hack-runner-a/b/c`、`--sw-hack-success`、`--sw-hack-tag-command/tool/plugin`；`crimson` 还覆盖 `--sw-hack-error-head`。`--sw-pink-500` 不随强调色变化。所有读取 `--sw-blue-*` / `--sw-cyan-*` 的 `--dsw-alias-*` 语义 token 会自动跟随预设变化。

**骇入窗口调色变量（`--sw-hack-*`，默认 silver）**：

```css
--sw-hack-head-a: #3a2a6b;      --sw-hack-head-b: #2a2f66;      --sw-hack-head-c: #16204a;
--sw-hack-win-head-a: #2d2a63;  --sw-hack-win-head-b: #1a2350;
--sw-hack-runner-a: #3f7dff;    --sw-hack-runner-b: #9a6bff;    --sw-hack-runner-c: #ff6fae;
--sw-hack-success: #53e7bd;     --sw-hack-error-head: #4a1424;
--sw-hack-tag-command: #ff9ec6; --sw-hack-tag-tool: #9ec1ff;   --sw-hack-tag-plugin: #b98bff;
```

这些变量由 `.swh-main-head`、`.swh-window-head`、`.swh-window[data-swh-state="error"]`、`.swh-main-runner`、`.swh-window-status`、`.swh-act-tag[data-kind=...]` 消费。

**主题别名说明**：`--sw-theme-*`（`skin.css:57-64`）中当前只有 `--sw-theme-canvas` 被 body 背景消费；其余 `--sw-theme-panel/raised/input/line/primary/accent/secondary` 是预留别名，目前没有被规则读取，改动它们不会改变界面。

### 1.2 DSH 0.4.0 语义 token（`html body[data-dsh-silver-wolf]`）

皮肤 token 块覆盖以下官方语义令牌（名称均为 0.4.0-rc.1 实际名称）：

| 类别 | 被覆盖的 token（节选/分组） | 对应含义 |
|---|---|---|
| 画布/面板 | `--dsw-alias-bg-base`、`--dsw-alias-bg-layer-1/2/3`、`--dsw-alias-bg-overlay`、`--dsw-alias-bg-module-platform`、`--dsw-alias-bg-skeleton`、`--dsw-alias-bg-multi-select`、`--dsw-alias-bg-mask-1/2/3` | 画布、面板、平台块、骨架、多选、遮罩 |
| 侧栏/菜单/气泡 | `--dsw-specific-sidebar-fill`、`--dsw-specific-input-major`、`--dsw-menu-surface-fill`、`--dsw-specific-menu`、`--dsw-specific-selector`、`--dsw-specific-bubble`、`--dsw-specific-bubble-highlight`、`--dsw-specific-tip`、`--dsw-alias-menu-group-header-fill`、`--dsw-alias-menu-icon`、`--dsw-alias-tooltip-bg`、`--dsw-alias-tooltip-key-bg`、`--dsw-alias-toast-bg`、`--dsw-alias-toast-label`、`--dsw-alias-turn-trigger-bg`、`--dsw-alias-turn-trigger-bg-hover`、`--dsw-specific-sidebar-nav-item-active`、`--dsw-specific-sidebar-nav-item-active-accent`、`--dsw-specific-sidebar-nav-item-hover` | 菜单、模型选择器、提示、气泡、侧栏行等实色表面 |
| 边框/文字 | `--dsw-alias-border-l1/l2/l2-darkmode-thin/l3/l4`、`--dsw-alias-border-selected`、`--dsw-alias-border-inverted/inverted2`；`--dsw-alias-label-primary/primary-bluish/primary-dimmed/primary-foreground/primary-inverted/secondary/tertiary/caption/dimmed/deep-diving/deep-diving-shimmer` | 层级边框与文本色阶 |
| 品牌/按钮/状态 | `--dsw-alias-brand-primary`、`--dsw-alias-brand-primary-invert`、`--dsw-alias-brand-text`、`--dsw-alias-button-primary-fill/hover/dimmed`、`--dsw-alias-button-info-fill/hover`、`--dsw-alias-button-elevated-fill`、`--dsw-alias-button-floating-fill/hover`、`--dsw-alias-button-tool-bar-fill/hover`、`--dsw-alias-button-ghost-active-fill/border/hover`、`--dsw-alias-button-contrast-fill`、`--dsw-alias-state-business-primary/tertiary`、`--dsw-alias-state-idle-primary`、`--dsw-alias-state-error-primary/secondary`、`--dsw-alias-state-success-primary/secondary/tertiary`、`--dsw-alias-state-warn-primary/secondary/tertiary`、`--dsw-alias-state-done-primary`、`--dsw-alias-state-warn-label` | 品牌强调、按钮各态、成功/警告/错误/完成状态 |
| Markdown/链接 | `--dsw-alias-link`、`--dsw-alias-markdown-citation`、`--dsw-alias-markdown-inline-code`、`--dsw-alias-markdown-code-block`、`--dsw-alias-markdown-code-block-banner`、`--dsw-alias-markdown-code-segment-selected`、`--dsw-alias-markdown-code-segment-unselected`、`--dsw-alias-markdown-placeholder`、`--dsw-alias-markdown-tag` | 链接、行内代码、代码块、代码段选中态与占位色 |
| 交互/焦点 | `--dsw-alias-interactive-bg-hover`、`--dsw-alias-interactive-bg-hover-solid`、`--dsw-alias-interactive-bg-hover-accent`、`--dsw-alias-interactive-bg-hover-danger`、`--dsw-alias-interactive-bg-active`、`--dsw-focus-ring-color`（= `--sw-blue-500`）、`--dsw-focus-ring-width`（`1.5px`） | hover/active 底色与品牌蓝焦点环 |
| 文档/卡片/差异/JSON | `--dsw-alias-bg-document-preview`、`--dsw-alias-bg-document-selection`、`--dsw-alias-label-document-preview`、`--dsw-alias-card-fill`、`--dsw-alias-card-fill-hover`、`--dsw-alias-card-tile-fill`、`--dsw-alias-hovercard-bg`、`--dsw-alias-hovercard-label-primary/secondary/tertiary`、`--dsw-alias-hovercard-state-done/error`、`--dsw-alias-appearance-selected-fill/border`、`--dsw-alias-settings-card-fill/stroke`、`--dsw-alias-file-diff-added-bg/gutter/marker`、`--dsw-alias-file-diff-deleted-bg/gutter/marker`、`--dsw-alias-code-diff-added/deleted`、`--dsw-alias-json-tree-property/keyword/number/string/punctuation/icon/hover` | 预览、卡片、外观选择、设置卡、diff 与 JSON 树 |
| 阴影/滚动条 | `--dsw-radius-xs/sm/md/lg/xl/panel`（均为 `0px`）、`--dsw-corner-shape: square`、`--dsw-elevation-stroke/panel/prominent/soft`、`--dsw-shadow-lv1/lv2/lv3`、`--dsw-menu-backdrop-filter: none`、`--dsw-mask-blur: none`、`--dsw-alias-scrollbar-bg-l1/l2`、`--dsw-alias-scrollbar-hover-l1/l2`、`--dsw-alias-switch-thumb`、`--dsw-alias-toast-action`、`--dsw-alias-tooltip-label`、`--dsw-alias-trajectory-accent` | 直角、硬像素投影、无毛玻璃、滚动条与杂项 |

注意命名：行内代码是 `--dsw-alias-markdown-inline-code`；代码块是 `--dsw-alias-markdown-code-block` / `-banner`；菜单表面是 `--dsw-menu-surface-fill` / `--dsw-specific-menu`；文档预览是 `--dsw-alias-bg-document-preview` / `--dsw-alias-bg-document-selection` / `--dsw-alias-label-document-preview`。

`--dsw-specific-sidebar-nav-item-hover` 在当前 0.4.0-rc.1 源码中已无定义/消费，皮肤保留该行仅作历史兼容，不驱动现行界面；排查“某个 token 改了没反应”时先确认 DSH 是否仍读取它。

## 2. 全局圆角兜底与画布

```css
body[data-dsh-silver-wolf] *,
body[data-dsh-silver-wolf] *::before,
body[data-dsh-silver-wolf] *::after {
  border-radius: 0 !important;
}
```

- 全树只强制 `border-radius: 0 !important`，**不再**逐元素写 `corner-shape: square !important`；同时把 `--dsw-radius-xs/sm/md/lg/xl/panel` 设为 `0px`，`--dsw-corner-shape` 设为 `square`。DSH 0.4.0 的 `corner-shape.css` 已用 `@supports` + 通用选择器读取 `--dsw-corner-shape`，因此不需要皮肤重复全树规则。
- 这是对 DSH 中硬编码 `border-radius: 50%`、`999px`、`100px` 的最终兜底；滚动条 thumb 不在 `*` 匹配范围，单独处理（见 8.4）。
- 画布像素网格画在稳定的 `body[data-dsh-silver-wolf]` 上（4px 网格 + 两个 radial 渐变，`background-attachment: fixed`）；`#root`、frame 透明，侧栏收合时不重绘整页 frame。
- `[data-conversation-content]` 设置 `isolation: isolate`，使负 `z-index` 的壁纸只在该容器内生效。
- 目标 Electron 44.11.5 / Chromium 152 支持 `corner-shape`（Chrome 139+）、`color-mix`（111+）与 `@media (width <= ...)`；不涉及 `@property`/`@container`。

## 3. 画布、侧栏、聊天区

| 选择器（0.4.0-rc.1 当前哈希） | 目的 |
|---|---|
| `.mP3x-q_frame` | 透明化 frame；`prefers-reduced-motion: no-preference` 下施加 `grid-template-columns 280ms cubic-bezier(0.22, 1, 0.36, 1)`，`[data-dragging]` 时改为 `none` |
| `.mP3x-q_centerCol` | 透明化中央列，露出 body 网格与聊天区壁纸 |
| `.mP3x-q_sidebarCol` | 侧栏列深黑底 `--sw-base-950`、1px `--sw-line-700` 右边 |
| `.an3WzG_root`、`.an3WzG_header` | 聊天根与头部透明；header 加 1px 分段下边线 |
| `.an3WzG_composerSeat` | Composer 座透明（不再画遮挡壁纸的渐隐底色）；0.4.0 另有稳定属性 `[data-composer-seat]` 可作后续替换 |
| `[data-conversation-content]` | `isolation: isolate`；容纳负 `z-index` 的壁纸层 |
| `.wtg9ga_root` | 侧栏实心底 + 4px 像素点阵/顶部蓝紫渐变、1px 右边 |
| `::selection` | 青色 28% 半透明选区，文字 `--sw-text-100` |

上述哈希均为 0.4.0-rc.1 实际构建产物；旧的 `:is(旧哈希, 新哈希)` 回退写法已全部移除。

## 4. 实心面板、菜单、弹层

```css
body[data-dsh-silver-wolf] :is(
  [role="dialog"],
  [role="alertdialog"],
  [role="menu"],
  [role="listbox"],
  [data-menu-material],
  .AnXs9G_panel
)
```

- 实心底 `--sw-panel-900` + 4px 淡像素格；1px `--sw-line-600` 边；硬投影 `6px 6px 0 rgb(0 0 0 / 45%)` + 1px 淡内描边；`backdrop-filter: none`（含 `-webkit-` 前缀）。
- `:is([data-slot="sidebar.settings"] [role="dialog"], .AnXs9G_panel)` 使用非对称切角：右上 18px、左下 26px。`.AnXs9G_panel` 是 0.4.0 设置面板当前类名，已在构建产物中验证。
- `[role="dialog"]`、`[role="alertdialog"]`、`[role="menu"]`、`[role="listbox"]`、`[data-menu-material]` 的 `::backdrop` 关闭 `backdrop-filter`。
- `[role="tooltip"]`：`#050811` 实底、`--sw-blue-800` 边、`3px 3px 0` 硬投影、无 `backdrop-filter`。
- `hr`、`[role="separator"]`：2px/2px 分段像素线（`repeating-linear-gradient(90deg, ...)`）。
- 菜单表面同时由 `--dsw-menu-surface-fill`、`--dsw-specific-menu` 等 token 兜底；`[data-menu-material]` 是 DSH 0.4.0 `MenuSurface` 的稳定属性，优先于任何菜单哈希。

## 5. 文本、链接、焦点、标签页与阅读区

| 选择器 | 目的 |
|---|---|
| `a` / `a:hover` | 链接使用 `--sw-cyan-500` / `--sw-cyan-400`，青色文字光晕 |
| `button, a, input, textarea, select, [role="button"], [role="menuitem"], [role="option"], [role="tab"]` 的 `:focus-visible` | 全局 `1.5px solid var(--sw-blue-500)` 外环，`outline-offset: 1px`，并清掉宿主 `box-shadow`；`--dsw-focus-ring-color` 同步为 `--sw-blue-500`、`--dsw-focus-ring-width: 1.5px`。**焦点是品牌蓝，不是粉红。** |
| `[role="tablist"]` / `[role="tab"]` / `[role="tab"][aria-selected="true"]` | 标签条深黑底、1px 分段边；未选 tab 深色面板、hover 提亮、选中态蓝色边 + `--sw-panel-800` 底 |
| `[class*="tabActive"]::after` | 活动标签底部粉红强调线 |
| `[class*="session"]:is([aria-current="page"], [aria-selected="true"], [data-active="true"])::before` | 会话选中项左侧 2px 粉红像素标记（0.4.0 会话行 `wnFoaW_sessionRow` + `aria-selected` 可命中） |

**可聚焦阅读区的 inset 焦点环**（不再 `outline: none`）：

```css
body[data-dsh-silver-wolf] :is(
  [role="tabpanel"],
  [data-document-preview],
  [data-textpreview-body],
  [data-textpreview-plain],
  [data-textpreview-page],
  [data-textpreview-state],
  [data-code-viewer]
):focus-visible {
  outline: 1.5px solid var(--sw-blue-500) !important;
  outline-offset: -1.5px !important;
  box-shadow: inset 0 0 0 1.5px var(--sw-blue-500) !important;
}
```

0.4.0 代码预览的稳定属性是 `[data-code-viewer]`；`skin.css` 中仍保留 `[data-code-preview]` 作为旧属性别名，但 0.4.0 实际由 `[data-code-viewer]` 命中，新规则请勿再依赖旧名。Composer 内部编辑器的焦点规则见第 6 节。

粉红只用于停止按钮、活动标签下划线、会话/设置激活标记、提问提示、错误态与骇入层错误/命令标签等强调位置；正文、焦点环和常规按钮以蓝/青为主。

## 6. Composer、输入控件、按钮

### 6.1 Composer 与输入

| 选择器 | 目的 |
|---|---|
| `[data-composer-card]` | 透明化自身、移除 border/box-shadow/outline，设 `position: relative; isolation: isolate` |
| `[data-composer-card]::before` | 外层 1px 边框面，`z-index: -2`，右上 14px / 左下 22px 切角；默认 `--sw-composer-border`（`#52689e`），带 `background-color/filter` 120ms 过渡 |
| `[data-composer-card]::after` | 内层网格面，`inset: 1px`、`z-index: -1`，右上 13px / 左下 21px 切角；4px 点阵 + 细格栅 + 顶部蓝紫渐隐 |
| `[data-composer-card]:focus-within::before` | 焦点态边框改为 `--sw-blue-500`，`drop-shadow(0 0 4px rgb(93 121 255 / 55%))` |
| `[data-composer-card] :is([contenteditable="true"], textarea):focus`、`:focus-visible` | `outline: none`、`box-shadow: none`；常规/聚焦/选中状态外观一致，不绘制额外的下划线；聚焦提示仅由容器 `focus-within::before` 的蓝边承担 |
| `[data-composer-card] [contenteditable="true"], [data-composer-card] textarea` | 透明底、`--sw-text-100` 字、`--sw-cyan-500` 光标、无边框/阴影 |
| `input:not([type="range"]):not([type="checkbox"]):not([type="radio"])`、`textarea`、`select` | 实心输入底 `--sw-input-900`、1px `--sw-line-500` 边、内阴影、文本色 |
| `:is(input, textarea)::placeholder` | `--sw-text-400` 占位色 |
| `:is(input, textarea, select):focus` | 蓝边 + `0 0 0 1px rgb(93 121 255 / 35%)` 外晕 |

JS `installComposerAddOffset()` 用 `[data-composer-card] button[class*="_add"], [data-composer-card] [class*="_tools"] > button:first-child` 找到添加按钮，内联写入 `translate: 10px 0 !important` 并标记 `data-sw-add-offset`；0.4.0 实际命中 `GRgSLq_add`，只移动按钮本身，不移动编辑器/模式/发送按钮。

### 6.2 发送与停止按钮（InputBar）

0.4.0 InputBar 的发送、排队、插话、停止按钮共用 `GRgSLq_primary`，停止态由按钮内 `svg > rect` 区分。CSS 选择器：

```css
/* 基础：34×34、蓝底；aria-label 为 zh/en 回退 */
body[data-dsh-silver-wolf] :is(
  [data-composer-card] button[class*="GRgSLq_primary"],
  button[aria-label="发送消息"], button[aria-label="排队发送"], button[aria-label="插话发送"],
  button[aria-label="Send message"], button[aria-label="Queue message"], button[aria-label="Steer message"],
  button[aria-label="停止生成"], button[aria-label="Stop generating"]
)

/* 停止专用：粉红底 */
body[data-dsh-silver-wolf] :is(
  [data-composer-card] button[class*="GRgSLq_primary"]:has(svg > rect),
  button[aria-label="停止生成"], button[aria-label="Stop generating"]
)
```

- 发送/排队/插话：34×34 直角、`--sw-blue-600` 实底、白箭头、内嵌高低光；hover `--sw-blue-500`；disabled `#1a2133` 底 / `#8d9ab8` 字 / 图标 `opacity: .45`。
- 停止：`--sw-pink-500` 实底、白方块；hover `#ff6b9b`；disabled `#2a1b24` 底 / `#9a7a88` 字；`svg rect { rx: 0; ry: 0 }` 把宿主 3px 圆角方块改成直角。
- `aria-label` 仅覆盖简体中文/英文，其他语言由 `GRgSLq_primary` + `:has(svg > rect)` 兜底，不要再依赖 aria 标签作为主选择器。

### 6.3 通用 primary / outline / 审批按钮

| 选择器 | 目的 |
|---|---|
| `button[class*="_primary"]`（**无尾下划线**） | 0.4.0 `Button` 的 primary 变体（`O0EOaW_primary` 等）：蓝底、白字、1px 蓝边、内嵌高光/暗边、直角 |
| `button[class*="_primary"]:hover:not(:disabled)` | 主蓝提亮 |
| `button[class*="_primary"]:disabled` | `#1a2133` 底、`#8d9ab8` 字、`#2a3349` 边、`opacity: 1` |
| `button[class*="_outline"]`（**无尾下划线**） | 0.4.0 outline 变体（`O0EOaW_outline` 等）：透明底、1px `--sw-line-600` 边、`--sw-text-200` 字 |
| `button[class*="_outline"]:hover:not(:disabled)` | `--sw-panel-800` 底、`--sw-blue-700` 边、`--sw-text-100` 字 |
| `[class*="Zf6DNq_actionRow"] > button:first-child` | 0.4.0 审批卡片拒绝/取消按钮：`#141821` 黑灰底、`#2a3143` 边；hover `#1c2230`。注意是 `actionRow` 的直接按钮，不再经过 `_actions` 包装选择器 |
| `[data-question-key] button[class*="_outline"]` | 用户问题面板的跳过/拒绝项：同上黑灰底与 hover |
| `[class*="Zf6DNq_actionRow"] > button:last-child` | 审批确认按钮：`--sw-blue-600` 实底、白字、1px 蓝边 |

## 7. 聊天气泡、工具卡、设置卡

| 选择器 | 目的 |
|---|---|
| `[data-chat-flow-kind="user"] [class*="_bubble"]` | 用户气泡 `--sw-panel-850` 底 + 4px 网格 + 1px `--sw-line-600` 边、硬投影、右下 8px 切角 |
| `[data-chat-flow-kind="steering"] [class*="_bubble"]` | 插话气泡同上 |
| `[class*="_userStack"] [class*="_bubble"]` | 用户/队列气泡兜底 |
| `[class*="_flowItem"] [class*="_card"]` | 工具/流程卡 `--sw-panel-900` 实心底 + 2px 硬投影 |
| `[data-tool] > [class*="_card"]` | 工具卡实心底 |
| `[class*="_settingsCard"]` | 通用设置卡兜底；0.4.0 主设置页主要依赖 `--dsw-alias-settings-card-fill/stroke` 与 `.AnXs9G_options`，该子串当前只在实验性语音输入包命中 |
| `[data-chat-flow-kind="turn-process"] [class*="_callRow"]`、`[data-chat-flow-kind="tool-call"] [class*="_callRow"]` | 工具调用行：1px 边 + `rgb(9 13 25 / 72%)` 底 |
| `[class*="Zf6DNq_card"]`、`[class*="Nksazq_card"]`、`[class*="wnLwla_card"]`、`[class*="ZG377q_card"]` | 0.4.0 审批/提问/计划/工具卡片：`--sw-panel-900` 底、`--sw-line-600` 边、5px 硬投影、右上 14px / 左下 18px 切角 |
| `[class*="wnLwla_waitStatus"]` | 提问自动拒绝/倒计时等待状态：`--sw-text-200` + `font-variant-numeric: tabular-nums` |

`_skeleton` 为 `:is([class*="_skeleton"], [class*="_skeleton"] > *)`（只到直接子级，不再全后代 `*`）：`#11182a` 底 + 4px 像素格栅。

## 8. 银狼部件、壁纸、加载态与滚动条

### 8.1 银狼部件

| 选择器 | 目的 |
|---|---|
| `[class*="_brandName"]::after` | `SW // VIP` 徽章；绝对定位在品牌文字右侧 `7px`，高 16px、9px/700 字、字距 `.1em`，右上/左下 5px 切角、青蓝描边与微光；不参与品牌行布局。`@media (width <= 1080px)` 隐藏 |
| `[class*="_avatar"]` | 头像框：`position: relative; overflow: visible`、1px `--sw-blue-500` 边、外圈 2px `--sw-base-950` + 蓝晕；不含兔耳/角 |
| `.sw-avatar-pin` | JS 追加的 14×16 小徽章，图片 `./assets/silver-wolf-badge.png`，`image-rendering: pixelated`；`pointer-events: none` |

JS `installAvatarPins()` 只给位于 `.wtg9ga_root`、`[data-slot="sidebar.settings"]`、`[role="dialog"]`、`[data-shortcut-modal="settings"]` 内、16–40px 见方的 `[class*="_avatar"]` 非 `IMG` 节点加 pin；0.4.0 当前命中侧栏账户/设置头像。`SW // VIP` 不推挤侧栏开关或改变品牌行宽度。

### 8.2 壁纸与可调项

| 选择器 / 变量 | 目的 |
|---|---|
| `.sw-wallpaper-frame` | JS 仅在 `wallpaperEnabled !== false` 时挂载到 `[data-conversation-content]` 第一个子节点；`aria-hidden="true"`、`data-sw-wallpaper` |
| `position: absolute; left: 50%; top: var(--sw-wallpaper-top, 47%); z-index: -1` | 在聊天列居中、位于消息之下；位置变量由设置写入 |
| `width: min(96%, 1200px, calc(92vh * 1.074))` | 随聊天列/视口缩放；`<=720px` 时上限 `min(96%, 900px, calc(92vh * 1.074))` |
| `opacity: var(--sw-wallpaper-opacity, 0.19)` | 默认基础不透明度 **0.19** |
| `clip-path: polygon(...)` | 左上 28 / 右上 62 / 右下 26 / 左下 52px 非对称切角 |
| `mask-image` 双线性渐变 + `mask-composite: intersect` | 四边柔化；`contain: paint; backface-visibility: hidden` |
| `[data-content-phase="hero"] .sw-wallpaper-frame` | 首屏空会话：`top: calc(var(--sw-wallpaper-top, 47%) - 3%)`；`opacity: min(0.75, calc(var(--sw-wallpaper-opacity, 0.19) * 1.7))`（默认约 0.323） |
| `[data-content-phase="active"] .sw-wallpaper-frame` | 对话中：`opacity: var(--sw-wallpaper-opacity, 0.19)`，位置用 `--sw-wallpaper-top` |
| `body[data-dsh-silver-wolf][data-sw-motion="full"] .sw-wallpaper-frame` | 仅在 `prefers-reduced-motion: no-preference` 下启用 `opacity 240ms linear` 过渡 |

设置项（`dsh.skin-settings.v1 -> silver-wolf`）：`wallpaperEnabled`（默认 `true`，关闭时 JS 不挂载/移除 frame）、`wallpaperOpacity`（6–60，默认 19，写入 `--sw-wallpaper-opacity` = 值/100）、`wallpaperPosition`（`top`/`center`/`bottom` → `--sw-wallpaper-top` 为 `40%`/`47%`/`54%`）。`<=720px` 时 `.sw-wallpaper-frame` 另有 `opacity: calc(var(--sw-wallpaper-opacity, 0.19) * 0.8)`。壁纸宽度仍只由 CSS 计算，没有宽度滑杆或宽度令牌改动。

壁纸资产当前为 **`assets/silver-wolf-chat.webp`**（JS 加 `?v=2.1.1` 缓存参数，`fetchPriority: low`、`decoding: async`）；皮肤清单中的预览图为 **`preview/dark.webp`**，随包附带的骇入窗口截图是 **`preview/hack-windows.webp`**。`lib/index.js` 的公开资产白名单只服务 webp 壁纸与 png/svg 图标，不服务旧 png 壁纸。

### 8.3 加载态、扫描线与闪烁

| 选择器 | 目的 |
|---|---|
| `[class*="spinner"]`、`[class*="Spinner"]`、`[class*="loading"]`、`[class*="Loading"]` | 直角化 + `animation-timing-function: steps(8, end)` + `filter: drop-shadow(0 0 3px var(--sw-glow-cyan))` |
| 发送/停止按钮 `::after` | `sw-scan 7.5s linear infinite` 像素扫描线（9 组 InputBar 主按钮选择器）；`[data-sw-motion="off"]` 与 `prefers-reduced-motion: reduce` 下 `display: none` |
| `.sw-flicker-css` / `@keyframes sw-flicker` | 无 Web Animations 时的 CSS 闪烁回退；`full` 档由 JS 单调度器驱动（每个按钮随机 5–60s 一次，280ms `steps(1,end)`，最多跟踪 300 个，单次 `Element.animate`）；`lite`/`off`/系统 reduce 时停用 |
| `.swh-main::after` / `swh-scan`、`.swh-main-runner` / `swh-runner` | 仅在 `.swh-root.is-in.is-ready` 时启用；见第 9、11 节 |

### 8.4 滚动条

```css
body[data-dsh-silver-wolf] ::-webkit-scrollbar-thumb {
  background: var(--sw-line-500) !important;
  border: 2px solid transparent !important;
  background-clip: content-box !important;
  border-radius: 0 !important;
  corner-shape: square !important;
}
body[data-dsh-silver-wolf] ::-webkit-scrollbar-thumb:hover {
  background: var(--sw-blue-700) !important;
  background-clip: content-box !important;
}
```

已移除 `scrollbar-color`。Chromium 会给设置了非 `auto` `scrollbar-color` 的元素丢弃全部 `::-webkit-scrollbar*` 规则，维护时**不要**再把标准 `scrollbar-color` 加到 `*` 或滚动容器上；四枚 `--dsw-alias-scrollbar-*` token 仍由皮肤覆盖为蓝紫深色。宿主默认的 `999px` 圆角 thumb 由这里的 `border-radius: 0` + `corner-shape: square` 显式压平。

## 9. 动效档、减少动效、强制颜色与窄窗口

### 9.1 `data-sw-motion` 三档

| 档位 | CSS 行为 |
|---|---|
| `full`（默认） | 全部动效启用：按钮扫描线、壁纸过渡（仅 no-preference）、主窗扫描线/进度条（仅 ready）、小窗状态脉冲、JS 闪烁 |
| `lite`（精简） | `.swh-main::after { display: none }`；`.swh-main-runner { animation: none; transform: translateX(70%) }`；`.sw-wallpaper-frame, .swh-root, .swh-main, .swh-window` 与 `.swh-window-status::before` 的 transition/animation 置空；JS `effectiveMotion()` 返回 `lite`，停止闪烁。按钮 `sw-scan` 仍按原规则，系统 reduce 时才隐藏 |
| `off`（关闭） | 上述过渡/动画全部停用；按钮 `sw-scan` `display: none`；`.swh-main::after { display: none }`；`.swh-main-runner { animation: none; transform: none; opacity: 0.55 }`；`.sw-flicker-css` 也停用；JS 闪烁停用 |

系统 `prefers-reduced-motion: reduce` 始终优先：CSS 媒体查询停用 `.sw-wallpaper-frame`/`.sw-flicker-css` 的动画与过渡，隐藏全部 9 组按钮 `::after` 扫描线，停掉 `.swh-main::after`、`.swh-main-runner`、`.swh-window-status::before` 动画及 `.swh-root`/`.swh-main`/`.swh-window` 过渡；JS `effectiveMotion()` 在系统 reduce 时返回 `lite`（用户已设为 `off` 时返回 `off`），不调度闪烁。

### 9.2 强制颜色（`@media (forced-colors: active)`）

- `body[data-dsh-silver-wolf] :is(.swm-card--active, .swm-official--active)`：`outline: 2px solid Highlight; outline-offset: 2px`。
- `body[data-dsh-silver-wolf] :is(.swh-root, .sw-wallpaper-frame)`：`display: none !important`（隐藏装饰性骇入层与壁纸，避免遮挡系统色）。
- `body[data-dsh-silver-wolf] :is(button, input, select, textarea):focus-visible`：`outline: 2px solid Highlight !important`。

### 9.3 窄窗口

- `@media (width <= 1080px)`：隐藏 `[class*="_brandName"]::after` 的 `SW // VIP` 徽章，避免挤压宽侧栏。
- `@media (width <= 720px)`：壁纸宽度上限降为 900px 公式，opacity 乘 `0.8`。

## 10. 0.4.0 组件映射、设置页与外部面板

### 10.1 文档/代码预览与插件管理条

| 选择器 | 对应组件/用途 |
|---|---|
| `[class*="_3R73eq_page"]`、`[class*="_3R73eq_preview"]`、`[data-code-viewer]` | 文档预览页面/预览区与 0.4.0 代码查看器透明底（让宿主背景与 token 生效）；CSS 另保留 `[data-code-preview]` 旧别名 |
| `[class*="_3R73eq_header"]`、`[class*="_3R73eq_path"]`、`[class*="JAd_rG_document"]` | 文档预览头部/路径/文档文字使用 `--sw-text-100` |
| `.V7pFBG_pageBar:is([data-plugin-bar], [data-natural])::before` | 插件管理页粘性标题遮罩上重画 `--sw-base-900` 底 + 4px 网格，`background-size: 4px 4px`、`background-attachment: fixed`；0.4.0 的稳定触发属性是 `data-plugin-bar` 与 `data-natural` |
| `[class*="wnLwla_waitStatus"]` | 见第 7 节 |

其余 0.4.0 组件主要靠第 1 节语义 token、第 2 节圆角兜底与第 4 节面板规则覆盖，不逐个重写组件样式。

### 10.2 设置页（`AnXs9G_*`）

| 选择器 | 目的 |
|---|---|
| `[data-shortcut-modal="settings"]` | 设置面板：`--sw-panel-850` 底、1px `--sw-line-700` 边、直角、`7px 7px 0` 硬投影 |
| `.AnXs9G_overlay`、`.AnXs9G_mask` | 设置遮罩：`rgb(2 4 10 / 78%)` 实色、无 `backdrop-filter` |
| `.AnXs9G_panel` | 面板主体：加入第 4 节实心面板组，右上 18px / 左下 26px 切角 |
| `.AnXs9G_navTitle`、`.AnXs9G_navCell`、`.AnXs9G_navLabel`、`.AnXs9G_header`、`.AnXs9G_close`、`.AnXs9G_options` | 文字色 `--sw-text-100` |
| `.AnXs9G_nav`、`.AnXs9G_header` | `--sw-panel-900` 底、`--sw-line-700` 边、直角 |
| `.AnXs9G_navCell:hover`、`.AnXs9G_close:hover` | hover `--sw-panel-800` |
| `.AnXs9G_navCell.AnXs9G_active` | `--sw-panel-800` 底 + 左侧 `inset 2px 0 0 var(--sw-pink-500)` 活动标记 |
| `.AnXs9G_options :is(input, textarea, select, button, [class*="_card"], [class*="_row"])` | 设置项控件直角、`--sw-line-600` 边 |

0.4.0 设置页的新选项（外观卡片、字号、下拉、开关等）仍主要依赖 1.2 的 token 覆盖，而不是逐个哈希写样式。

### 10.3 外部右侧面板

| 选择器 | 目的 |
|---|---|
| `.lc-root` | `dsh-context` 等外部侧栏画布：`--sw-base-950` 底、`--sw-text-100` 字 |
| `.lc-card` | 卡片实心底、1px 边、直角、硬投影 |
| `.lc-title`、`.lc-title-label` | 标题文字 `--sw-text-100` |

`.lc-*` 属外部插件自有类名，不在 DSH 核心包中；未安装该插件时规则不命中，升级外部插件后需单独核验。客户端持续保留 `data-ds-dark-theme`，对这些按深色属性判断的插件是第二重保障；独立窗口/iframe/canvas 内部不在本 CSS 作用域。

### 10.4 Windows 顶部“应用 / 编辑”标题栏按钮

Windows 桌面的标题栏菜单按钮位于 preload 创建的 **open shadow root**（`[data-windows-menu]`）中。`installWindowsCaptionStyle()` 在首次挂载时、或通过统一 DOM hub + 有界重试（最多 24 次，前 6 次 1.2s、之后 4s）找到后，向该 shadow root 注入样式：

- `[role=menubar]` 间距置零；
- `button` 直角（`border-radius: 0` + `corner-shape: square`）；
- `button:hover` / `button[aria-expanded=true]` 使用 `--dsw-alias-interactive-bg-hover` 与 `--dsw-alias-label-primary`；
- `button:focus-visible` 使用 `2px solid var(--dsw-focus-ring-color, #86a5ff)` 内描边（offset `-2px`，随皮肤为品牌蓝）。

附加样式随客户端清理移除；**点击后弹出的系统菜单弹层**由 Windows 原生绘制，CSS 无法修改其圆角/背景。

## 11. 银狼骇入窗口（`.swh-*`）

这是皮肤自己的 DOM（不是 DSH 选择器），但排查显示问题时很有用。`hackEnabled` 为 `true` 时 `installHackOverlay` 常驻一个 `.swh-root`；仅当当前会话运行中或等待用户回答（`pendingInteraction` 为 `question`/`plan-review`）时进入 `is-ready` 可见态。

### 11.1 选择器与交互

| 选择器 | 作用 |
|---|---|
| `.swh-root` | 全屏固定层、`z-index: 45`、**`pointer-events: none`**、`aria-hidden="true"`；`.is-in.is-ready` 时淡入（opacity 260ms） |
| `.swh-root .swh-main` | 大窗口：`width: min(520px, calc(100vw - 24px))`；`pointer-events: auto`（仅 ready 态；`:not(.is-ready)` 强制 none），`cursor: grab; touch-action: none`；可拖动；非工作时移到视口下方并 `opacity: 0` |
| `.swh-main-head` / `.swh-main-title` / `.swh-main-flag` | 头部“银狼工作中”与 `SW // HACK`；背景读 `--sw-hack-head-a/b/c` |
| `.swh-main-stage` / `.swh-main-logo` / `.swh-main-core` | 左侧 SVG 图标（`assets/hack/main_window_logo.svg`）与右侧时钟/进度区 |
| `.swh-main-ask` | 提问提示“问你点事，回答我就行”；`[hidden]` 时 `display: none` |
| `.swh-main-caption` / `.swh-main-clock` | “工作时间”与 `mm:ss` / `hh:mm:ss` 等宽数字 |
| `.swh-main-runner-track` / `.swh-main-runner` | 进度轨道与 32% 宽的流动块；基础 `transform: translateX(-100%)`，仅 `.swh-root.is-in.is-ready` 时启用 `swh-runner 2.4s linear infinite` |
| `.swh-main::after` / `@keyframes swh-scan` | 扫描线；基础 `opacity: 0`，仅 `.swh-root.is-in.is-ready` 时启用 `swh-scan 5.4s linear infinite` |
| `.swh-main-activity` / `.swh-act-tag` / `.swh-act-text` | 底部活动行（11px）；标签按 `data-kind=think/command/tool/plugin` 使用 `--sw-cyan-400` / `--sw-hack-tag-*`；活动行单行省略 |
| `.swh-window` / `.is-in` / `.is-out` | 小窗：`width: min(300px, 68vw)`、`z-index: 2`、**`pointer-events: none`**；进出场用 opacity/transform 320ms；拖拽期间（`activeDrags`）暂停新窗口生成与 burst |
| `.swh-window-head`（含 `data-swh-handle`） | 小窗唯一可交互区：`pointer-events: auto; cursor: grab; touch-action: none`；拖动标题栏；在 `done`/`error` 态轻点头部也可关闭（`running` 态轻点不关闭） |
| `.swh-window-title` / `.swh-window-status` / `.swh-window-close` | 标题、状态文字、24×24 关闭按钮（`data-swh-close`，`tabindex="-1"`，`aria-label="关闭"`）；hover 粉红 |
| `.swh-window-body` / `.swh-window-logo` | 图标区（`assets/hack/child_window_logo.png`）：`pointer-events: none`、`-webkit-user-drag: none`，不可拖拽 |

大窗口与小窗共用硬边像素阴影：`box-shadow: 6px 6px 0 rgb(0 0 0 / 55%), inset 0 0 0 1px rgb(93 121 255 / 14%)`，1px 边，无模糊外阴影。小窗内容（除 header）不接收指针事件，关闭按钮用 `tabindex="-1"` 移出 Tab 顺序，避免装饰层抢焦点。

### 11.2 小窗三态

JS `spawnWindow()` 设置 `el.dataset.swhState = status`（即 `data-swh-state`），状态文字来自 `HACK_STATUS_TEXT`：

| `data-swh-state` | 状态文字 | CSS 与 JS 行为 |
|---|---|---|
| `running` | `运行中…` | 状态文字 `--sw-cyan-400`，`::before` 画 6px 当前色方块并运行 `swh-pulse 1.1s steps(2,end) infinite`；`tool/call` 产生，最多同时 3 个 running（第 4 个会把最旧 running 置为 done）；无 `callId` 的 fallback 1.4s 后自动 done |
| `done` | `已完成√` | 状态文字 `--sw-hack-success`；`burst()`/无结果工具/`turn/start`/`turn/end` 结算；轻点头部或 × 可关闭 |
| `error` | `失败×` | 窗口边框与状态文字 `--sw-pink-500`，头部渐变改为 `--sw-hack-error-head` → `--sw-hack-win-head-b`；`tool/result` 中 `data.error !== undefined` 或 `message.isError === true` 触发；轻点头部或 × 可关闭 |

### 11.3 与 DSH 交互的 JS 逻辑

- 会话绑定：`ctx.sessions.binding(sessionId).eventSource` 读取事件快照与订阅；`ctx.sessions.list` 的 `byId[sessionId].running` 决定是否显示大窗；`ctx.get('uiSession:sessionStatus')`（并兼容 `uiSession.sessionStatus` / `ctx.uiSession.sessionStatus`）的 `pendingInteraction` 决定提问态，`question` / `plan-review` 或缺失 kind 均视为 asking。
- 事件：`tool/call` 读取 `name`、`callId` 并显示活动行/开 running 小窗；`tool/result` 从 `message.toolCallId` / `data.callId` / `data.source.callId` 关联小窗，按错误标记 `error`；`turn/start`、`turn/end` 结算 running；`assistant/message` 触发 burst；`transient` 的 reason/think chunk 进入活动行。
- 所有观察器/定时器/订阅随 `installHackOverlay` 返回的清理函数移除；`hackEnabled` 为 false 时整个 overlay unmount。

## 12. 设置页管理器（`.swm-*`）与数据键

管理器 UI 由本包 `lib/client.js` 的 React 组件渲染（样式 `.swm-*`），注册到 DSH 的 `settings.section`（`id=skins`、`order=20`）。它独立于 DSH 内部哈希；激活银狼时 `.swm-root` 的 `--swm-accent` 为 `--sw-blue-600`、`--swm-cyan` 为 `--sw-cyan-400`，并随 `data-sw-accent` 预设变色；圆角使用 `--swm-radius(-md): 0px`。预览图加载失败会显示 `.swm-modal-error` 文本，关闭按钮自动聚焦且 Esc 可关闭预览。

相关数据键与事件：

| 键/事件 | 含义 |
|---|---|
| `dsh.skin-manager.active.v1` | 当前激活皮肤 id（`silver-wolf` / `official` / 其他包）；仅作首屏缓存与 Host 不可用回退，权威 active 来自 `GET /api/skin-manager/list` |
| `dsh.skin-settings.v1` | JSON 对象，皮肤桶在 `silver-wolf` 下：`hackMaxWindows` 1–40 默认 18；`hackEnabled` 默认 true；`motion` `full`/`lite`/`off` 默认 `full`；`accent` `silver`/`matrix`/`crimson` 默认 `silver`；`wallpaperEnabled` 默认 true；`wallpaperOpacity` 6–60 默认 19；`wallpaperPosition` `top`/`center`/`bottom` 默认 `center` |
| `dsh:skin-setting-change` | 设置变更事件，`detail: { skinId: 'silver-wolf', key, value, settings }`；同时监听 `storage` 事件以跨窗口同步 |
| `dsh:silver-wolf-command` | `detail: { command: 'hack-clear' }`，由设置页“清空小窗口”按钮派发，overlay 立即清空小窗但不改上限 |

Host 路由（`lib/index.js`）：`/api/skin-manager/list`、`/api/skin-manager/preview`（GET），`/api/skin-manager/activate`、`/api/skin-manager/import`、`/api/skin-manager/uninstall`（POST）；资产路由 `/skin-assets/silver-wolf/`。设置页的“皮肤列表/预览”使用 Host 管理接口，“银狼·主题调校”即时写入 `localStorage` 并应用到当前 body，不需要重启。详见 `lib/index.js` 与 `INSTALL.md`。

## 13. 明确未覆盖 / 不受 CSS 控制

- **Windows 原生窗口圆角、原生标题栏与系统菜单弹层**：OS 绘制，不在 DOM 内；标题栏按钮位于 shadow root（见 10.4），系统菜单本体不可改。
- **iframe、内嵌网页、canvas 终端、第三方 webview**：跨文档，全局 CSS 不穿透。
- **第三方插件自己的组件**：不做普遍改写；仅对 `.lc-*` 等少量已知外部区域提供兜底，未安装或外部类名变化时不命中。
- **SVG 图标内部的圆形/圆角路径**：通用 `border-radius` 不影响 `<circle>` 等内部几何；停止方块由 `.swh`/发送停止规则里的 `svg rect` 几何属性单独处理。
- **DSH 升级新增或重命名的哈希类名**：全局 `border-radius` 兜底与语义 token 仍会生效，但新面板/新按钮可能退回宿主样式；需按第 14 节重新 grep。
- **强制颜色模式**：`forced-colors: active` 下骇入层与壁纸整体隐藏，重点颜色交给系统 `Highlight`/`Canvas`，不保留像素装饰色。
- **macOS 官方 Darwin 令牌**：`html[data-platform='darwin'] body[data-ds-dark-theme]` 对 `--dsw-specific-menu` 与 sidebar glass token 的特异性高于 `html body[data-dsh-silver-wolf]`；当前皮肤未覆盖 sidebar glass，macOS 上菜单/侧栏玻璃可能仍带官方灰蓝，属已知边界。

## 14. 审计建议

### 14.1 检查残余圆角与角形

在运行中的页面开发者工具控制台执行（只读，不改 DOM）：

```js
[...document.querySelectorAll('body[data-dsh-silver-wolf] *')]
  .map(el => [el, getComputedStyle(el).borderRadius])
  .filter(([, r]) => r && !/^0(px)?( 0(px)?){0,3}$/.test(r))
  .slice(0, 50)
  .map(([el, r]) => `${el.tagName}.${el.className} => ${r}`)
```

正常情况下应为空数组。`*` 规则不覆盖 `::-webkit-scrollbar-thumb` 等伪元素，若滚动条仍有圆角，检查 8.4；若普通元素有圆角，优先检查是否是新哈希或 SVG 内部几何。

### 14.2 检查状态与 token 是否生效

```js
const b = document.body;
const cs = getComputedStyle(b);
console.log('silver-wolf:', b.hasAttribute('data-dsh-silver-wolf'));
console.log('dark:', b.hasAttribute('data-ds-dark-theme'));
console.log('accent:', b.getAttribute('data-sw-accent') || 'silver');
console.log('motion:', b.getAttribute('data-sw-motion'));
console.log('wallpaper:', cs.getPropertyValue('--sw-wallpaper-opacity').trim(), cs.getPropertyValue('--sw-wallpaper-top').trim());
console.log('bg-base:', cs.getPropertyValue('--dsw-alias-bg-base').trim());
console.log('label-primary:', cs.getPropertyValue('--dsw-alias-label-primary').trim());
console.log('focus-ring:', cs.getPropertyValue('--dsw-focus-ring-color').trim(), cs.getPropertyValue('--dsw-focus-ring-width').trim());
```

若 `data-dsh-silver-wolf` 为 true 但某区域仍是官方灰，先检查该元素读取的 `--dsw-alias-*` / `--dsw-*` token 是否已被皮肤覆盖，再检查是否有更高特异性的官方规则；优先补语义 token 或稳定 `data-*` 选择器，不要直接重写整个组件。

### 14.3 新版本哈希审计

所有 `[class*="_..."]` 与 `[class*="..._..."]` 属性子串选择器（如 `[class*="GRgSLq_primary"]`、`[class*="_primary"]`、`[class*="_outline"]`、`[class*="_add"]`、`[class*="_tools"]`、`[class*="_bubble"]`、`[class*="_card"]`、`[class*="_row"]`、`[class*="_brandName"]`、`[class*="_avatar"]`、`[class*="tabActive"]`、`[class*="session"]`、`[class*="Zf6DNq_actionRow"]`、`[class*="Zf6DNq_card"]`、`[class*="Nksazq_card"]`、`[class*="wnLwla_card"]`、`[class*="ZG377q_card"]`、`[class*="_3R73eq_page"]`、`[class*="_3R73eq_preview"]`、`[class*="_3R73eq_header"]`、`[class*="_3R73eq_path"]`、`[class*="JAd_rG_document"]`、`[class*="wnLwla_waitStatus"]` 等）都是按 **0.4.0-rc.1** 安装包的 `lib/client.js` 构建产物 grep 验证过的；升级 DSH 后它们不保证继续命中：

1. 从安装版 `resources/app/dsh/node_modules/@deepseek-ai/*/lib/client.js`（以及 `dsh-web-frontend/dist/assets/*.css`）确认实际 DSH 版本；
2. 对 `skin.css` 中出现的新旧哈希类名（`mP3x-q_`、`an3WzG_`、`wtg9ga_`、`AnXs9G_`、`Zf6DNq_`、`Nksazq_`、`wnLwla_`、`ZG377q_`、`_3R73eq_`、`JAd_rG_`、`V7pFBG_`、`GRgSLq_`）逐项 grep，确认命中包与 DOM 含义；
3. 同时检查稳定属性（`data-composer-card`、`data-code-viewer`、`data-document-preview`、`data-question-key`、`data-plugin-bar`、`data-menu-material` 等）是否仍存在；
4. 只保留当前 0.4.0 的映射并替换失效哈希；不再追加旧版本回退（2.1.0 起已放弃 0.2/0.3 兼容）；
5. 运行 `node --check lib/client.js`，重新打包/安装到 profile 并完整重启验证，不要只靠热刷新。

### 14.4 升级 DSH 的推荐流程

- 先确认 `resources/app/dsh/package.json` 的版本与 `engines.dsh` 约束（当前 `^0.4.0-rc.1`）；
- 提取并比较 CSS Modules 哈希、语义 token 名与 0.4.0 稳定 `data-*` 属性；
- 更新 `skin.json` 的 `dshCompatibility`、`package.json` / `lib/client.js` 的 `VERSION`、`lib/index.js` 资产白名单，并记录到 `CHANGELOG.md`；
- 检查 `exports.inject`（`slots`、`uiWorkspace`、`sessions`、`uiSession`、`uiSession:sessionStatus`）与 Host `ctx.get(...)` 服务名是否仍存在；
- 用最小验证（启动日志、设置页与“主题调校”、主界面网格、菜单、提问/审批卡片、文档/代码预览、三档动效、三种强调色、壁纸显隐/位置/透明度、骇入小窗 running/done/error、强制颜色）逐项确认；
- 更新文档中的版本基准与兼容声明。

相关链接：[README.md](README.md) ｜ [INSTALL.md](INSTALL.md) ｜ [CHANGELOG.md](CHANGELOG.md)
