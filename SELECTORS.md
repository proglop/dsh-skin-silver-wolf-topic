# 选择器、令牌与兼容基准清单

本文件记录 `skin.css` 覆盖了 DSH Desktop 的哪些 DOM、哪些 CSS module 哈希、哪些稳定的属性和令牌，以及升级 DSH 后如何审计。它同时服务于维护者和排查“某个区域又变回官方样式”的用户。

**当前基准：DSH Desktop 0.3.0-rc.4（皮肤 2.0.3）。** 旧版本兼容范围：0.3.0-rc.2 / rc.3、0.2.1-rc.5、0.2.2-rc.1 / rc.3 / rc.5。旧版本没有逐个实机启动验证；保留旧哈希/旧服务路径作为回退。

## 0. 阅读须知与作用域

- 皮肤激活时由客户端在 `<body>` 上维护 `data-dsh-silver-wolf`，同时强制 `data-ds-dark-theme`（浅色兜底）。大部分规则以 `body[data-dsh-silver-wolf] ...` 开头，因此官方外观或其他皮肤激活时不会误命中。
- **语义 token** 挂在 `html body[data-dsh-silver-wolf]`，特异性高于官方 `body[data-ds-dark-theme]`。这解决了 DSH 0.3.0 中官方 dark token 与皮肤 token 特异性相同、加载顺序导致皮肤色被覆盖的问题。
- **哈希类名**（如 `mP3x-q_*`、`wtg9ga_*`、`V7pFBG_*`、`NYOO6G_*`、`_3R73eq_*`）由 Vite CSS Modules 生成，会随 DSH 构建变化；每次升级应重新审计。稳定属性（`data-composer-card`、`data-conversation-content`、`data-chat-flow-kind`、`role=*`、`aria-label` 等）优先。
- 样式加载顺序：`lib/client.js` 通过 `/skin-assets/silver-wolf/skin.css?v=<VERSION>` 注入 `<link>`；`apply()` 会先注册管理器设置页和管理器样式，再按当前活动皮肤决定是否加载视觉层。官方外观时视觉层不加载（或跳过），管理器页面仍保留。
- `skin.css` 按编号组织：1 颜色层、2 圆角兜底与画布、3 实心面板/菜单、4 文本/链接/焦点/文件标签、5 Composer/输入/主要按钮、6 聊天行/气泡/工具卡、7 银狼部件、8 壁纸、9 加载/扫描/闪烁、10 滚动条、11 减少动效、12 窄窗口、13 设置页、14 外部侧栏、15 文档预览、16 骇入窗口与 0.3.0 兼容规则。注意文件中骇入窗口与 0.3.0 兼容规则都使用了 “16.” 标题，靠后的规则依次追加；维护时不要依赖注释编号定位。

## 1. 全局圆角兜底与画布

```css
body[data-dsh-silver-wolf] *,
body[data-dsh-silver-wolf] *::before,
body[data-dsh-silver-wolf] *::after {
  border-radius: 0 !important;
  corner-shape: square !important;
}
```

- 同时把 `--dsw-radius-xs/sm/md/lg/xl/panel` 设为 `0px`，`--dsw-corner-shape` 设为 `square`。
- 这是对 DSH 中硬编码 `border-radius: 50%`、`999px`、`100px`、`corner-shape: round` 的最终兜底；新组件即使没被专门写选择器，圆角也会被压平。
- 画布像素网格画在稳定的 `body[data-dsh-silver-wolf]` 与 `#root` 上，而不是整页 frame 元素上；这样侧栏展开/收合时不必每帧重绘全屏 4px 图案。
- 壁纸层和网格都处于内容之下；`[data-conversation-content]` 设置 `isolation: isolate`，使负 z-index 的壁纸只在该容器内生效。

## 2. 画布、侧栏、聊天区

| 选择器 | 目的 |
|---|---|
| `:is(.BynINW_frame, .mP3x-q_frame)` | 蓝紫深黑画布底层兼容（0.2.x 旧哈希 + 0.2.2/0.3.0 现哈希）；`prefers-reduced-motion: no-preference` 时给侧栏 280ms/300ms 过渡 |
| `:is(.BynINW_centerCol, .mP3x-q_centerCol)` | 透明化中央列，让 body 网格与聊天区壁纸可见 |
| `:is(.BynINW_sidebarCol, .mP3x-q_sidebarCol)` | 侧栏深黑底、1px 蓝边 |
| `:is(._2H3hWW_root, .wtg9ga_root)` | 侧栏实心底 + 5px 像素点阵；0.3.0 侧栏仍使用 `wtg9ga_*` |
| `:is(.Dc7zOa_root, .an3WzG_root)` | 聊天根透明，显示底层网格/壁纸 |
| `:is(.Dc7zOa_header, .an3WzG_header)` | 透明头部 + 1px 分段下边线 |
| `[data-conversation-content]` | `isolation: isolate`；容纳负 z-index 壁纸层 |
| `:is(.Dc7zOa_composerSeat, .an3WzG_composerSeat)` | 底部实心渐隐，保证输入器文字可读；皮肤为避免旧渐变遮挡已改为透明/简化（注释见 CSS 2 节） |
| `::selection` | 青色半透明选区 |

旧哈希 `.BynINW_*`、`.Dc7zOa_*`、`_2H3hWW_*` 保留在 `:is(...)` 中作为 0.2.x 回退；0.3.0-rc.4 仍沿用 `mP3x-q_*`、`an3WzG_*`、`wtg9ga_*`。

## 3. 实心面板、菜单、弹层

```css
body[data-dsh-silver-wolf] :is(
  [role="dialog"],
  [role="alertdialog"],
  [role="menu"],
  [role="listbox"],
  [data-menu-material],
  [data-radix-popper-content-wrapper] > *,
  .wCInkW_panel
)
```

- 实心底 `--sw-panel-900`，`backdrop-filter: none`。
- 1px 蓝灰边 + 硬像素投影，不使用毛玻璃。
- `.wCInkW_panel` 与 `[data-slot="sidebar.settings"] [role="dialog"]` 使用非对称切角：右上 18px、左下 26px。
- `[role="tooltip"]`、`[class*="bubble"][role="tooltip"]`：实黑底、蓝边、硬投影。
- `hr`、`[role="separator"]`：2px/2px 分段像素线。
- 同时覆盖 `--dsw-menu-surface-fill` 与 `--dsw-specific-menu` 为实色面板，避免菜单（例如模型选择器）使用 DSH 默认的半透明 `rgba(48,49,54,0.64)`。
- 0.3.0 新卡片类（审批、提问、计划等）在 0.3.0 兼容区另行覆盖，详见第 8 节。

## 4. 文本、链接、焦点、标签页与文档预览

| 选择器 | 目的 |
|---|---|
| `a` / `a:hover` | 链接使用蓝色强调色，hover 提亮 |
| `button, a, input, textarea, select, [contenteditable="true"], [role="button"], [role="menuitem"], [role="option"], [role="tab"]:focus-visible` | 1px 粉红 outline + 1px 粉红阴影；并把 `--dsw-focus-ring-color` 设为粉红，使宿主已有 focus box-shadow 跟随 |
| `[data-composer-card] :is([contenteditable="true"], textarea):focus-visible` | 输入器外框本身已承担焦点指示，编辑区不再叠加内层粉红环 |
| `[role="tablist"]` / `[role="tab"]` | 顶部文件/文档标签条：直角、深色底、hover 高亮、`aria-selected="true"` 选中态 |
| `[class*="tabActive"]::after` | 活动标签底部强调线 |
| `[data-document-preview]`、`[data-textpreview-body]`、`[data-textpreview-plain]`、`[data-textpreview-page]`、`[data-textpreview-state]`、`[data-code-preview]` 及 `:focus-visible` | 文件/文档预览阅读面不画包围整块内容的焦点环；输入框/按钮保留自身焦点样式 |
| `[class*="session"]:is([aria-current="page"], [aria-selected="true"], [data-active="true"])::before` | 会话选中项左侧像素标记 |

粉红只用于焦点、活动标记和停止按钮等高强调位置；正文与面板仍以蓝紫/蓝灰为主。

## 5. Composer、输入控件、主要按钮

| 选择器 | 目的 |
|---|---|
| `[data-composer-card]` | 透明化自身，避免裁切菜单；移除矩形 outline/box-shadow |
| `[data-composer-card]::before` | 外层 1px 边框面，`z-index:-2`，沿右上 14px / 左下 22px 切角裁切；普通边框为蓝灰 `#465a8c` |
| `[data-composer-card]::after` | 内层网格面，`inset:1px`、`z-index:-1`；4px 点阵 + 细格栅铺满左右边缘 |
| `[data-composer-card]:focus-within::before` | 焦点态沿右上/左下切角闭合的蓝色边框 + 轻微光晕（皮肤后续改为调色板蓝色，见 CSS 注释） |
| `[data-composer-card] button[class*="RlGAzG_add"]` | JS `installComposerAddOffset()` 将添加文件按钮内联平移 10px；只移动按钮，不移动编辑器/模式/发送 |
| `[data-composer-card] [contenteditable="true"]` | 透明编辑区、青色光标、无圆角 |
| `[data-composer-card] textarea` | 同上 |
| `input:not([type="range"]):not([type="checkbox"]):not([type="radio"])` | 实心输入底 + 1px 边 + 内阴影 |
| `textarea`、`select` | 同上 |
| `input::placeholder`、`textarea::placeholder` | 蓝灰占位色 |
| `:is(input, textarea, select):focus` | 皮肤输入焦点边 |

### 发送按钮

```css
button[aria-label="发送消息"],
button[aria-label="排队发送"],
button[aria-label="插话发送"],
button[aria-label="Send message"],
button[aria-label="Queue message"],
button[aria-label="Steer message"]
```

- 可发送：34×34 正方形；`--sw-blue-600` 实底；白色箭头；只有 inset 高光/暗边，没有外发光。
- `:disabled`：黑灰实底；箭头 `opacity: .3`；无粉红、无发光。
- `:hover:not(:disabled)`：主蓝提亮。

### 停止按钮

```css
button[aria-label="停止生成"],
button[aria-label="Stop generating"]
```

- 粉红 `--sw-pink-500` 实底、白色方块；`svg rect { rx:0; ry:0 }` 把宿主 3px 圆角方块改成直角。

### 通用 primary / outline / 审批按钮

| 选择器 | 目的 |
|---|---|
| `button[class*="_primary_"]` | 确认类按钮：蓝实底、白字、直角 |
| `button[class*="_primary_"]:disabled` | 黑灰实底 |
| `button[class*="_outline_"]` | 透明底、1px 蓝灰边 |
| `button[class*="_outline_"]:hover` | 深蓝面板底 |
| `[class*="j_8BDW_actionRow"] > button:first-child` | 旧版批准/拒绝面板拒绝按钮：黑灰实底 |
| `[class*="j_8BDW_actionRow"] > button:last-child` | 旧版批准面板允许按钮：蓝色实底 |
| `[data-question-key] button[class*="_outline_"]` | 用户问题面板拒绝项：黑灰实底 |

## 6. 聊天气泡、工具卡、设置卡

| 选择器 | 目的 |
|---|---|
| `[data-chat-flow-kind="user"] [class*="_bubble"]` | 用户气泡实心面板、右下 8px 切角 |
| `[data-chat-flow-kind="steering"] [class*="_bubble"]` | 插话气泡同上 |
| `[class*="_userStack"] [class*="_bubble"]` | 兜底用户/队列气泡 |
| `[class*="_flowItem"] [class*="_card"]` | 工具/流程卡实心底 + 硬投影 |
| `[data-tool] > [class*="_card"]` | 工具卡实心底 |
| `[class*="_settingsCard"]` | 设置卡实心底 |
| `[data-chat-flow-kind="turn-process"] [class*="_callRow"]` | 工具调用行：1px 边 + 半透明深底 |
| `[data-chat-flow-kind="tool-call"] [class*="_callRow"]` | 工具调用行 |
| `.j_8BDW_card` | 旧版批准卡片实心 + 非对称切角 |
| `.P2izSq_card` | 旧版问题卡片实心 + 非对称切角 |
| `.mAtvLq_card` | 旧版计划/问题卡片实心 + 非对称切角 |
| `wnLwla_waitStatus`（0.3.0-rc.3+） | 提问自动拒绝/倒计时等待状态文字：`--sw-text-200` + 等宽数字 |

## 7. 银狼部件、壁纸、加载态与动效

### 银狼部件

| 选择器 | 目的 |
|---|---|
| `[class*="_brandName"]::after` | `SW // VIP` 活动徽章，绝对定位在 `deepseek HARNESS` 右侧 7px；切角、青蓝描边、微光，不参与品牌行布局 |
| `[class*="_avatar"]` | 24px 账户头像框基座，隐藏圆角、加蓝色像素边；**没有**兔耳/角伪元素 |
| `.sw-avatar-pin` | JS 追加的小像素徽章；14×16，`image-rendering: pixelated` |

`SW // VIP` 不推挤侧栏开关或改变品牌行宽度；宽度 ≤1080px（0.3.0 侧栏较宽，阈值相应下调）时隐藏，避免窄侧栏裁切。用户头像只保留方形边框和小徽章，没有耳朵/角。

### 壁纸

| 选择器 | 目的 |
|---|---|
| `.sw-wallpaper-frame` | JS 插入到 `[data-conversation-content]` 第一个子节点 |
| `width: min(96%, 1200px, 92vh * 1.074)` | 随聊天区/窗口自适应放大；移动端另有窄屏公式 |
| `position:absolute; left:50%; top:47%; z-index:-1` | 聊天区居中、位于所有内容之下 |
| `clip-path: polygon(...)` | 左上 28 / 右上 62 / 右下 26 / 左下 52px 非对称切角 |
| `mask-image` 双线性渐变 | 四边柔化，避免硬矩形边 |
| `[data-content-phase="hero"]` | 首屏空会话时 44% 位置、0.34 不透明度 |
| `[data-content-phase="active"]` | 对话中 47% 位置、默认 0.24 不透明度 |
| `contain: paint` | 限制壁纸绘制范围，避免全尺寸滤镜与常驻 `will-change` |

壁纸宽度完全由 CSS 根据聊天区和视口计算，没有滑杆、localStorage 宽度设置或宽度变更事件；也没有改任何聊天宽度/字体令牌。

### 加载态与动效

| 选择器 | 目的 |
|---|---|
| `[class*="spinner"]`、`[class*="Spinner"]` | 方形化 + 8 步阶跃旋转 + 青色微光 |
| `[class*="loading"]`、`[class*="Loading"]` | 同上 |
| `[class*="_skeleton"]` | 4px 像素格栅骨架 |
| `*::-webkit-scrollbar-thumb` | 直角蓝色滚动条 |
| `*` 的 `scrollbar-color` | Firefox/标准属性 |
| 发送/停止/模式按钮 `::after` | 像素扫描线，7.5s 循环 |
| `.sw-flicker-css` | 无 Web Animations 时的 CSS 闪烁回退 |
| `@media (prefers-reduced-motion: reduce)` | 关闭扫描线、闪烁和本皮肤自定义过渡；宿主侧栏过渡仍由 DSH 自己的 reduced-motion 策略控制 |

JS 闪烁用 `Element.animate` 给每个按钮独立随机 5–60s 延迟，是真正随机，不是 CSS 固定周期。壁纸首屏挂载可能通过 `requestIdleCallback` 安排，避免与回复流式渲染抢主线程。

### 窄窗口

- `@media (width <= 720px)` / 小宽度规则：壁纸改用更小宽度上限；`<=1080px` 时隐藏品牌行徽章，避免挤压侧栏。

## 8. 0.3.0 新组件与语义令牌

### 8.1 0.3.0 兼容选择器（`skin.css` 末尾第 16 节）

| 选择器 | 对应组件/用途 |
|---|---|
| `[class*="Zf6DNq_actionRow"] [class*="Zf6DNq_actions"] > button:first-child` | 0.3.0 审批/计划卡片拒绝按钮：黑灰底、蓝灰边 |
| `[class*="Zf6DNq_actionRow"] [class*="Zf6DNq_actions"] > button:last-child` | 0.3.0 确认按钮：主蓝实底、白字 |
| `[class*="Zf6DNq_card"]`、`[class*="Nksazq_card"]`、`[class*="wnLwla_card"]`、`[class*="ZG377q_card"]` | 0.3.0 审批/提问/计划卡片实心底、硬投影 |
| `[class*="_3R73eq_page"]`、`[class*="_3R73eq_preview"]` | 0.3.0 文档预览页面/预览区透明底（让宿主/皮肤 token 生效） |
| `[class*="NYOO6G_renderer"]`、`[class*="NYOO6G_code"]` | 0.3.0 文档预览渲染器/代码区透明底 |
| `[class*="_3R73eq_header"]`、`[class*="_3R73eq_path"]`、`[class*="JAd_rG_document"]` | 文档预览头部/路径/文档文字使用 `--sw-text-100` |
| `[class*="wnLwla_waitStatus"]` | 0.3.0-rc.3 提问自动拒绝/倒计时状态文字 |

说明：0.3.0 把多个界面拆成独立包并换了一批哈希；这些规则是对新包名的追加映射，旧哈希仍保留。其余 0.3.0 组件主要靠第 1 节语义 token 覆盖（主题色、实心底、圆角兜底），不逐个重写组件样式。

### 8.2 0.3.0 语义令牌

皮肤 token 块（`html body[data-dsh-silver-wolf]`）与官方 dark token 的关键对齐关系：

| 皮肤令牌/覆盖 | 对应含义 |
|---|---|
| `--dsw-alias-bg-base`、`--dsw-alias-bg-layer-1/2/3`、`--dsw-alias-bg-module-platform` | 画布、面板、平台模块底色 → 皮肤深黑/面板色（覆盖 0.3.0 默认官方灰） |
| `--dsw-alias-label-primary/secondary/tertiary/caption` | 主文字、次文字等 → 皮肤蓝灰文本色 |
| `--dsw-alias-label-markdown-code-block`、`--dsw-alias-markdown-code-block*` | 行内代码/代码块/代码段底色 |
| `--dsw-alias-button-elevated-fill` | 新会话/抬升按钮底色（0.3.0 设置页、侧栏按钮） |
| `--dsw-alias-appearance-selected-fill/border` | 设置页外观卡片（浅色/深色/跟随系统）选中态 |
| `--dsw-alias-menu-surface-fill` / `--dsw-specific-menu` | 菜单与模型选择器等弹出表面（实色，避免半透明） |
| `--dsw-alias-bg-module-platform`、`--dsw-alias-interactive-bg-hover` | 设置控件、hover 背景 |
| `--dsw-alias-document-*` / 卡片、悬浮卡、diff、JSON 树令牌（0.3.0 新增） | 文档预览和新卡片的语义色；无专门选择器时由 token 继承 |

若 0.3.0 新组件出现未皮肤化区域，优先检查它是否使用了未被皮肤覆盖的 `--dsw-alias-*` 令牌，其次再查新哈希类名；不要直接重写整个组件。

### 8.3 设置页与弹层

| 选择器 | 目的 |
|---|---|
| `[data-shortcut-modal="settings"]` | 0.2.2+ 独立设置面板：深色面板底、1px 边、直角、硬投影 |
| `.AnXs9G_overlay`、`.AnXs9G_mask` | 设置遮罩：深色、无 backdrop blur |
| `.AnXs9G_nav`、`.AnXs9G_header` | 设置导航与顶部：实心底、直角 |
| `.AnXs9G_navTitle`、`.AnXs9G_navCell`、`.AnXs9G_navLabel`、`.AnXs9G_header`、`.AnXs9G_close`、`.AnXs9G_options` | 文字颜色 |
| `.AnXs9G_navCell`、`.AnXs9G_close` :hover | 深色面板 hover |
| `.AnXs9G_navCell.AnXs9G_active` | 左侧 2px 粉红 active 标记 |
| `.AnXs9G_options :is(input, textarea, select, button, [class*="_card"], [class*="_row"])` | 设置项控件圆角、边框统一 |

0.3.0 设置页新增的选项（外观卡片、字号选择、权限/展示下拉、开关等）依赖第 8.2 节 token 覆盖，而不是单独哈希选择器；`html body[data-dsh-silver-wolf]` 提升特异性是必需的，否则官方 `body[data-ds-dark-theme]` 会在加载顺序上压过皮肤色。

### 8.4 外部右侧面板

| 选择器 | 目的 |
|---|---|
| `.lc-root` | `dsh-context` 等外部面板画布：深色底、文本色 |
| `.lc-card` | 卡片实心底、1px 边、直角、硬投影 |
| `.lc-title`、`.lc-title-label` | 标题文字色 |

外部插件常用 `body:not([data-ds-dark-theme])` 判断浅色；客户端会持续保持 `data-ds-dark-theme`（light 外观兜底），这些规则是第二重保障。若外部插件运行在独立窗口/iframe/canvas，则不在本 CSS 作用域内。

### 8.5 插件管理页顶部粘性标题

```css
body[data-dsh-silver-wolf] .V7pFBG_pageBar[data-natural]::before {
  background-color: var(--sw-base-900) !important;
  background-image: ...4px 网格... !important;
  background-size: 4px 4px !important;
  background-attachment: fixed !important;
}
```

0.3.0 插件管理页给粘性标题加了不透明 `--dsw-alias-bg-base` 遮罩，曾导致顶部区域没有像素网格；该规则在遮罩上重新绘制同色 4px 网格，同时保持滚动内容可读。

### 8.6 Windows 顶部“应用 / 编辑”按钮

Windows 桌面的标题栏菜单按钮位于 preload 创建的 **open shadow root**（`[data-windows-menu]`）中。`lib/client.js` 的 `installWindowsCaptionStyle()` 向该 shadow root 注入样式：

- `[role=menubar]` 间距置零；
- `button` 直角；
- `button:hover` / `button[aria-expanded=true]` 使用 `--dsw-alias-interactive-bg-hover` 和 `--dsw-alias-label-primary`；
- `button:focus-visible` 使用 2px 粉红内描边。

该注入会在 DOM 变化与定时器下重试，并在客户端清理时移除。**点击后弹出的系统菜单弹层**由 Windows 原生绘制，CSS 无法修改其圆角/背景。

## 9. 银狼骇入窗口（`.swh-*`）

这是皮肤自己的 DOM（不是 DSH 选择器），但排查显示问题时很有用：

| 选择器 | 作用 |
|---|---|
| `.swh-root` | 全屏固定层，`pointer-events: none`；`.is-in.is-ready` 控制整体淡入 |
| `.swh-main` | 大窗口；工作状态回桌面中央，非工作状态移到视口下方并禁用指针事件；可拖动 |
| `.swh-main-head` / `.swh-main-title` / `.swh-main-flag` | 标题“银狼工作中”与 `SW // HACK` 标记 |
| `.swh-main-stage` / `.swh-main-logo` / `.swh-main-core` | 左侧图标与右侧时钟/进度区 |
| `.swh-main-ask` | 提问提示“问你点事，回答我就行”；`hidden` 时隐藏 |
| `.swh-main-caption` / `.swh-main-clock` | “工作时间”标签与 `mm:ss` 时钟 |
| `.swh-main-runner-track` / `.swh-main-runner` | 进度轨道与单个 2.4s 线性流动块（`@keyframes swh-runner`） |
| `.swh-main-activity` / `.swh-act-tag` / `.swh-act-text` | 底部活动行；标签按 `data-kind=think/command/tool/plugin` 着色；活动行文本锁定 10px |
| `.swh-main::after` / `@keyframes swh-scan` | 大窗口扫描线 |
| `.swh-window` / `.is-in` / `.is-out` | 小窗口（300px 宽）；进出场状态；`is-dragging` 期间暂停生成/闪烁 |
| `.swh-window-head` / `.swh-window-title` / `.swh-window-status` / `.swh-window-close` | 标题、绿色“已完成√”、右上角关闭按钮 |
| `.swh-window-body` / `.swh-window-logo` | 图标区；图标 `pointer-events:none; -webkit-user-drag:none`，不响应原生拖拽 |

与 DSH 交互相关的 JS 逻辑（不在 CSS 文件里，见 `lib/client.js`）：

- 通过 `ctx.sessions` / `ctx.get('sessions')` 读取会话快照与事件源；
- 通过 `ctx.get('uiSession.sessionStatus')`（0.3.0+）或 `uiSession.sessionStatus` 属性（0.2.x）读取状态；
- 检测 `pendingInteraction`（`question` / `plan-review`）与事件 `tool/call`（`ask_user_question`）来收起小窗口并显示提示；
- 所有监听器、观察器和定时器随 `installHackOverlay` 返回的清理函数移除。

## 10. 设置页管理器（`.swm-*`）与数据键

管理器 UI 由本包 `lib/client.js` 的 React 组件渲染（样式 `.swm-*`），注册到 DSH 的 `settings.section`（`id=skins`、`order=20`）。它与 DSH 内部哈希无关，不需要在升级时改选择器。相关数据键：

| 键/事件 | 含义 |
|---|---|
| `dsh.skin-manager.active.v1` | 当前激活皮肤 id，默认 `silver-wolf`，`official` 表示关闭视觉层 |
| `dsh.skin-settings.v1` | `{ "silver-wolf": { "hackMaxWindows": 18 } }`；上限 1–40，默认 18 |
| `dsh:skin-setting-change` | 设置变化事件，`detail: { skinId: 'silver-wolf', key: 'hackMaxWindows', value }` |

Host 路由：`/api/skin-manager/list`、`/preview`、`/activate`、`/import`、`/uninstall`；资产路由：`/skin-assets/silver-wolf/`。详见 `lib/index.js` 与 `INSTALL.md` 第 5 节。

## 11. 明确未覆盖 / 不受 CSS 控制

- **Windows 原生窗口圆角和原生标题栏**：OS 绘制，不在 DOM 内。
- **系统菜单弹层**：点击左上角“应用/编辑”后由 Windows 原生 `Menu` 绘制，无法由 CSS 圆角/换色；但按钮本身位于 shadow root，已通过 JS 注入样式改造。
- **iframe、内嵌网页、canvas 终端、第三方 webview**：跨文档，全局 CSS 不穿透。
- **第三方插件自己的组件**（例如本机 `dsh-whale-widget`）：不会被本皮肤改写；只对 `.lc-*` 等少量已知外部区域提供兜底。
- **SVG 图标内部的圆形/圆角路径**：`border-radius` 不影响 SVG 内部 `<circle>`；需要逐个修改 path 的图标不属于“按钮圆角”范围。
- **DSH 升级新增的哈希类名**：全局 `*` 兜底仍会压平圆角，但新面板/颜色可能沿用新 token；需要按新 DOM 或新 token 补规则。

## 12. 审计建议

### 12.1 检查残余圆角

在运行中的页面开发者工具控制台执行（只读，不改 DOM）：

```js
[...document.querySelectorAll('body[data-dsh-silver-wolf] *')]
  .map(el => [el, getComputedStyle(el).borderRadius])
  .filter(([, r]) => r && !/^0(px)?( 0(px)?){0,3}$/.test(r))
  .slice(0, 50)
  .map(([el, r]) => `${el.tagName}.${el.className} => ${r}`)
```

正常情况下应为空数组。若出现条目，优先检查是否是新组件哈希；通常全局兜底已经覆盖，但仍需确认是否是 SVG 内部路径或非 DOM 内容。

### 12.2 检查 token 是否被官方覆盖

```js
const b = document.body;
const cs = getComputedStyle(b);
console.log('silver-wolf:', b.hasAttribute('data-dsh-silver-wolf'));
console.log('dark:', b.hasAttribute('data-ds-dark-theme'));
console.log('bg-base:', cs.getPropertyValue('--dsw-alias-bg-base').trim());
console.log('label-primary:', cs.getPropertyValue('--dsw-alias-label-primary').trim());
```

若 `silver-wolf` 为 true 但某个区域仍是官方灰（如 `#353638` / `#43454A`），通常是该区域使用了未覆盖的 token 或有更高特异性的规则；在元素上检查它读取的 `--dsw-alias-*` 变量，再补到 `html body[data-dsh-silver-wolf]` token 块，而不是把整个组件重写。

### 12.3 检查新版本哈希

1. 从运行中的 `app.asar` 提取 `dsh-web-frontend/dist/assets/*.css` 或各 `dsh-client-ui-*` 包；
2. 搜索 CSS module 生成的哈希前缀（如 `mP3x-q_`、`wtg9ga_`、`V7pFBG_`、`NYOO6G_`、`_3R73eq_`）；
3. 对比 `skin.css` 中已有选择器；
4. 只追加新映射或更新旧映射，保留旧版本选择器作为回退；
5. 修改后运行 `node --check`、重新打包、安装到 profile 并完整重启验证，不要只靠热刷新。

### 12.4 升级 DSH 的推荐流程

- 先确认 `app.asar` 的 `dsh/package.json` 版本；
- 提取并比较 CSS 哈希与语义 token 名称；
- 更新 `skin.json` 的 `dshCompatibility`、`package.json` 和 `lib/client.js` 的 `VERSION`，记录到 `CHANGELOG.md`；
- 检查 `exports.inject` 和 host `ctx.get(...)` 使用到的服务名是否仍存在；
- 用最小验证（启动日志、设置页、主界面网格、菜单、提问/审批卡片、文档预览、骇入窗口）逐项确认；
- 更新文档中的版本基准与兼容声明。

相关链接：[README.md](README.md) ｜ [INSTALL.md](INSTALL.md) ｜ [CHANGELOG.md](CHANGELOG.md)
