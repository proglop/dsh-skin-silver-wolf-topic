# 安装、升级与故障排查指南

本指南面向 **DSH Desktop** 用户，覆盖从零安装银狼皮肤、验证安装、在设置页管理多皮肤与主题调校、升级、回滚和排查常见问题。当前版本为 **2.1.0**，验证基准是 **DSH Desktop 0.4.0-rc.1**（`skin.json` 的 `dshCompatibility` 为 `0.4.0rc1`，`package.json` 的 `engines.dsh` 为 `^0.4.0-rc.1`）；旧版本未再验证，选择器与旧哈希回退已按 0.4.0 清理。

> 本包是**单包交付**：视觉皮肤（`ui-skin-silver-wolf`）、内置多皮肤管理器（设置 → 皮肤）和「银狼 · 主题调校」面板都在同一个 `dsh-skin-silver-wolf-topic` 包里。不要另外安装旧的 `dsh-skin-manager`。

## 1. 前置条件

- **DSH Desktop**：验证基准为 **0.4.0-rc.1**，`package.json` 声明 `engines.dsh: "^0.4.0-rc.1"`。更早版本未验证，CSS module 哈希选择器（`mP3x-q_*`、`wtg9ga_*`、`an3WzG_*`、`GRgSLq_*`、`AnXs9G_*`、`_3R73eq_*`、`JAd_rG_*`、`Zf6DNq_*` 等）与旧服务路径已按 0.4.0 清理。
- **网络**：npm、GitHub 方式需要能访问相应源；离线安装使用本地 `.tgz` 或解包目录。
- **运行环境**：由桌面端管理 profile，不要直接使用 `dsh plugin --profile desktop add ...` 命令；Desktop 是 Electron 保留 profile，该命令会被拒绝。
- **旧管理器**：如果曾经安装过 `dsh-skin-manager`，请先在插件管理器里卸载或禁用它，避免出现重复的“皮肤”设置分区。新管理器由本包自带。
- **外观**：皮肤是仅深色（`modes: ["dark"]`）的蓝紫主题；DSH 本身切换到浅色外观时，皮肤仍强制使用同一套深色配色与深色兜底。

## 2. 安装方式

### 方式 A：npm（包已发布时）

1. 打开 DSH Desktop：**设置 → 插件**。
2. 选择**安装第三方插件**入口。
3. 填写包名：

   ```text
   dsh-skin-silver-wolf-topic
   ```

   如果当前插件管理器要求显式指定源，请按管理器的提示填写（部分版本接受 `npm:` 前缀，具体以当前 DSH 版本的管理器支持为准）。
4. 等待安装结束；如果管理器提示需要重启，直接继续第 3 节。
5. **完全退出 DSH**（包括托盘/后台进程），再重新打开。

> npm 上是否有最新版本取决于发布状态；本仓库不会自动发布。可以用 `npm view dsh-skin-silver-wolf-topic version` 查看 registry 上的实际版本，再与 `package.json` 对照。

### 方式 B：GitHub

1. 在**安装第三方插件**入口填写：

   ```text
   github:proglop/dsh-skin-silver-wolf-topic
   ```

2. 如果安装因 pnpm 的 git 依赖策略失败，打开：

   ```text
   %USERPROFILE%\.dsh\profiles\desktop\pnpm-workspace.yaml
   ```

   按错误提示临时加入 `blockExoticSubdeps: false`，安装完成后建议改回，恢复安全策略。
3. 安装完成并**完全退出 DSH**后重新打开。

GitHub 方式拉取的是仓库默认分支；若包内 `package.json` 的版本与 npm 不同，以实际加载到 profile 的版本为准。

### 方式 C：本地 `.tgz` 或包目录（开发与离线）

1. 找到仓库 `dist/` 下最新的 `dsh-skin-silver-wolf-topic-<版本>.tgz`（当前为 2.1.0）。
2. 打开 DSH 的**安装第三方插件**入口，选择该 `.tgz`；或解包后选择**包含 `package.json` 的目录**。
3. 安装结束后**完全退出 DSH**再重新打开。

本地安装适合测试尚未发布的修改；每次修改源码后都要重新打包、重新安装，仓库中的文件不会自动同步到 profile。npm 发布包只包含 `package.json` 的 `files` 白名单（当前 20 个文件）；`assets/original/*`、旧 PNG（`assets/silver-wolf-chat.png`、`preview/*.png`）和 `tests/` 不随包分发。

## 3. 验证安装

### 3.1 加载位置

当前桌面 profile 的包目录：

```text
%USERPROFILE%\.dsh\profiles\desktop\node_modules\dsh-skin-silver-wolf-topic
```

该目录必须至少包含以下文件/目录（缺一个都可能导致客户端或 host 启动失败）：

```text
package.json
cordis.patch.yml
skin.json
skin.css
lib/
  index.js
  client.js
assets/
  silver-wolf-chat.webp
  silver-wolf-badge.png
  icons/silver-wolf.png
  hack/
    child_window_logo.png
    main_window_logo.svg
preview/
  dark.webp
  hack-windows.webp
```

通过 npm/`.tgz` 安装的包不应包含 `assets/original/` 或旧 PNG 存档；如果 profile 目录里残留旧 PNG 不影响加载，但当前代码与白名单只使用 webp 壁纸和 webp 预览。

### 3.2 版本与兼容性检查

在 PowerShell 或 cmd 中执行（需要本机有 Node）：

```sh
node -p "require(process.env.USERPROFILE + '/.dsh/profiles/desktop/node_modules/dsh-skin-silver-wolf-topic/package.json').version"
node -p "require(process.env.USERPROFILE + '/.dsh/profiles/desktop/node_modules/dsh-skin-silver-wolf-topic/skin.json').dshCompatibility"
```

预期分别输出当前包版本（2.1.0）和 `0.4.0rc1`。也可以检查客户端版本：

```sh
node -e "const p=require('fs').readFileSync(process.env.USERPROFILE + '/.dsh/profiles/desktop/node_modules/dsh-skin-silver-wolf-topic/lib/client.js','utf8'); console.log(p.match(/const VERSION = '([^']+)'/)[1])"
```

预期输出 `2.1.0`。如果 `package.json` 存在但 `lib/`、`assets/silver-wolf-chat.webp` 或 `preview/*.webp` 缺失，说明安装目录不完整，请按第 6.2 节恢复。`skin.json` 只记录 `dshCompatibility`，不包含版本号；真正的 DSH 版本门槛是 `package.json.engines.dsh`。

### 3.3 在 DSH 中确认

1. 完全退出并重启 DSH。
2. 打开 **设置 → 皮肤**。正常情况下会看到：
   - 官方外观卡片与“恢复官方”按钮；
   - “银狼 · 像素骇入”卡片（显示版本、webp 预览、“使用/当前使用”按钮）；
   - 「银狼 · 主题调校」设置区：强调色（银蓝/骇客绿/绯红）、动效强度（完整/精简/关闭）、壁纸开关/不透明度/位置、骇入窗口开关/上限滑杆与数字框/「清空小窗口」按钮。
3. 打开 **设置 → 插件**，确认 `dsh-skin-silver-wolf-topic` 已安装并启用，且没有旧的 `dsh-skin-manager` 行。
4. 观察主界面是否出现蓝紫像素网格、侧栏与输入器的直角/切角样式、品牌行 `SW // VIP` 标记。
5. 进入一个工作会话，确认中央出现“银狼工作中”大窗口，工具调用时出现三态小窗口（运行中…/已完成√/失败×）。

### 3.4 相关文件与日志

- Host 持久化的当前皮肤选择：`%USERPROFILE%\.dsh\profiles\desktop\silver-wolf-manager-state.json`（`{ version, active, updatedAt }`，由管理 API 原子写入）。
- 插件管理日志：`%USERPROFILE%\.dsh\profiles\desktop\.plugin-manager\logs\operation-*\pnpm.log`（路径以实际 profile 和操作目录为准）。
- 客户端/主进程崩溃日志：`%APPDATA%\@deepseek-ai\dsh-desktop\logs\`。
- 如果重启失败，优先查看日志中是否有 `Unexpected token`（JSON 文件 BOM）、`ERR_PNPM_EPERM`（目录被占用）或 `import failed`。

## 4. 安装后的常规流程

1. **设置 → 皮肤**：确认当前“银狼 · 像素骇入”处于使用状态；点击“预览”可查看 webp 效果图（Esc 或点击关闭）。
2. **恢复官方**：点击“恢复官方”；皮肤视觉层和骇入窗口关闭，但皮肤管理器页面保留；Host 把 `active` 持久化为 `official`。
3. **主题调校**：在「银狼 · 主题调校」中调整强调色、动效强度、壁纸显示/不透明度（6–60%，默认 19）/位置（偏上/居中/偏下）、骇入窗口开关与上限；全部即时生效并保存到 `dsh.skin-settings.v1` 的 `silver-wolf` 切片，不需要重启。
4. **小窗口上限**：范围为 1–40，默认 18。滑杆改动即时生效；右侧数字框是草稿输入，**失焦（Blur）或按 Enter 才提交**并夹取到 1–40，非法或空值恢复为上次合法值，不会立刻写回 18。「清空小窗口」只清空当前小窗口，不改变上限。
5. **壁纸**：聊天区中央银狼壁纸使用 `assets/silver-wolf-chat.webp`，随聊天区和窗口宽度自适应缩放；可在调校区关闭显示或调整不透明度/位置。
6. **骇入窗口**：
   - 大窗口：工作状态显示在桌面中央，可拖动，非工作状态移到视口外；标题为“银狼工作中”，每次进入工作状态重新开始计时。
   - 小窗口：工具调用时按 `callId` 弹出，先显示“运行中…”，结果到达后显示绿色“已完成√”或红色“失败×”；运行中最多同时 3 个，同时在场上限为 1–40（默认 18，18 个预设槽位循环，FIFO）；可拖动标题栏，点击标题栏在非 running 时关闭，右上角关闭按钮也可关闭。
   - 提问/计划确认：进入需要用户回答的步骤时，小窗口全部清空并暂停，大窗口显示“问你点事，回答我就行”；回答完成后恢复。
7. **重启时机**：皮肤切换、导入、卸载、安装新版本后，如果 Host 返回 `restartRequired: true`，页面会提示**完全退出 DSH** 再打开，不只是刷新页面。其他失败（如 `409` 冲突、`503` 服务不可用）按页面错误提示处理。

## 5. 管理器中各操作的具体行为

| 操作 | 用户看到的行为 | 底层行为与注意点 |
|---|---|---|
| 列表 | “设置 → 皮肤”列出官方外观与所有带合法 `skin.json` 的已安装皮肤；卡片显示版本、徽章、错误码 | 扫描当前 profile 的 `node_modules`（含 scoped 包与链接目录），再与 `pluginManager.listBundles()` 合并；`list` 返回 `{ managerPackage, managerAvailable, active, skins }`，每项含 `idConflict`/`error`。`listBundles()` 不可用时返回 `503`；磁盘扫描有 2 秒缓存 |
| 预览 | 点击“预览”弹出 webp 效果图；加载失败显示错误文案 | Host 按 `package` 直读 `skin.json` 声明的预览图（优先 `preview.dark`），只允许包内相对路径并经 `realpath` 防逃逸；8 MiB 上限；ETag/304、`Cache-Control: private, max-age=60`；预览结果缓存 3 秒；SVG 附加 sandbox CSP |
| 切换 | 点击“使用”；成功后页面重新载入，需要重启时提示完全退出 DSH | 发送 `{ active, package }`（`package` 优先；重复 id 未带 package 时 `409`）；Host 先启用目标、再禁用其它受管非管理器 bundle，失败按相反顺序回滚；返回 `{ active, changed, restartRequired, restartReason, persisted }`；管理器宿主包始终保持启用 |
| 恢复官方 | 点击“恢复官方” | 发送 `{ active: 'official' }`；关闭所有受管非管理器皮肤，管理器页面仍可用；Host 将 `active='official'` 持久化到状态文件 |
| 导入本地皮肤 | 点击“导入本地皮肤”并选择目录 | 目录必须是绝对路径且存在；Host 用 `realpath` 解析，校验合法包名、`skin.json` 为对象、`dsh.bundle.patch` 为非空字符串且指向包内真实文件，禁止管理器自身；以 `installBundle(directory, { enabled: false })` 安装但不自动启用，返回 `{ package, restartRequired, restartReason }` |
| 卸载皮肤 | 第一次点击“卸载”，5 秒内再点击“确认卸载”才执行 | 不能卸载管理器自身；卸载当前皮肤前先切回 `official`；发送 `{ id, package }`；Host 在启用时先禁用再 `removeBundle`，删除失败会恢复原启用状态并返回错误；`change` 不可移除/非受管返回 `400` |
| 主题调校 | 强调色、动效、壁纸、骇入窗口设置与「清空小窗口」 | 写入 `dsh.skin-settings.v1` 的 `silver-wolf` 切片并派发 `dsh:skin-setting-change`；body 维护 `data-sw-accent`/`data-sw-motion`/`--sw-wallpaper-opacity`/`--sw-wallpaper-top`；清空按钮派发 `dsh:silver-wolf-command`（`detail.command='hack-clear'`） |
| 当前皮肤归属 | 刷新或重启后仍保持上次选择 | Host 以 `<profile>/silver-wolf-manager-state.json` 为准并结合已启用 bundle 计算 `active`；`localStorage` 的 `dsh.skin-manager.active.v1` 只是缓存，`persisted:false` 表示状态文件写入失败但本次切换已生效 |

所有管理器路由只接受 owner peer（否则 `403`），并校验 `Origin` 与请求 `Host` 同源且协议匹配（缺失 `Origin` 放行）；POST 请求体必须是非空 JSON 对象，上限 64 KiB（超出 `413`）。管理 API 的错误状态码语义：`400` 参数/导入校验失败，`403` 非 owner 或跨源，`404` 未知皮肤/接口，`405` 方法不允许（带 `Allow`），`409` 重复 id/业务冲突/版本或 stop-profile 等错误码，`413` 请求体或预览图过大，`415` 预览图格式不支持，`503` 插件管理器暂不可用；失败统一返回 JSON `{ error }`，界面显示中文错误或通知。

## 6. 升级、回滚与恢复

### 6.1 正常升级

1. 在插件管理器安装新版本包（npm、GitHub 或新的 `.tgz`）。
2. **完全退出 DSH** 再重新打开。
3. 回到 **设置 → 皮肤** 确认版本号（2.1.0）与效果；`skin.json` 的 `dshCompatibility` 应为 `0.4.0rc1`。
4. 发布包里 `package.json.version`、`lib/client.js` 的 `VERSION`、`README.md`/`INSTALL.md`/`SELECTORS.md` 当前版本与 `CHANGELOG.md` 顶部条目应一致；如果界面显示的版本与实际不一致，检查 profile 是否加载了旧目录或旧缓存。

### 6.2 升级后皮肤失效、目录缺文件（pnpm EPERM）

典型现象：

- DSH 升级后皮肤突然不起作用；
- profile 的 `node_modules\dsh-skin-silver-wolf-topic` 目录存在，但只剩部分文件（例如有 `skin.json`/`skin.css`，却没有 `package.json`、`lib/`、`assets/`、`preview/*.webp`）；
- 插件管理器操作日志中出现类似：

  ```text
  [ERR_PNPM_EPERM] ... rename '...\dsh-skin-silver-wolf-topic\_tmp_...' -> '...\dsh-skin-silver-wolf-topic'
  ```

  原因是旧的加载进程占用了目录，pnpm 无法原子替换。

恢复方法（在完全关闭 DSH 后由有经验的用户/维护者执行）：

1. 备份整个 profile 的 `package.json`、`cordis.patch.yml`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`。
2. 关闭所有 DSH 进程，确认 `node_modules\dsh-skin-silver-wolf-topic` 不再被占用。
3. 用完整的新版本包重新安装，或解包后把完整包目录复制到 profile 的 `node_modules\dsh-skin-silver-wolf-topic`。
4. 确保 profile `package.json` 的依赖指向完整包路径/版本，锁文件也同步更新；**写入 JSON 必须使用 UTF-8 无 BOM**（PowerShell 5.1 的 `Set-Content -Encoding UTF8` 会写 BOM，DSH 的 `JSON.parse` 会报 `Unexpected token` 而启动失败）。
5. 重新启动 DSH，进入“设置 → 皮肤”确认 2.1.0 已加载，并确认壁纸资源为 `assets/silver-wolf-chat.webp`。

### 6.3 回滚

- 保留旧版本的 `.tgz`（例如 `dist/dsh-skin-silver-wolf-topic-<旧版本>.tgz`）和 profile 的备份目录即可回滚。
- 回滚时重新安装旧 `.tgz`，同步 profile 依赖并完整重启 DSH；旧版本与当前 DSH 0.4.0-rc.1 的兼容性需单独确认，旧版选择器可能已不适用。
- 回滚不会自动恢复主题调校与 `localStorage` 设置；需要时按第 8 节手动清理。Host 状态文件在旧版本中可能不被识别，回滚后以管理器页面显示为准。

## 7. 故障排查

| 现象 | 可能原因 | 处理 |
|---|---|---|
| 设置里没有“皮肤” | 包未启用/未完整加载，或旧 `dsh-skin-manager` 冲突 | 确认 package 安装完整且已启用；移除旧管理器；完全退出 DSH 再打开 |
| 皮肤完全不生效 | DSH 升级后客户端 import 失败、安装目录缺文件、或页面未重新加载 | 查看 `logs\crash-*-web-boot.log` / DevTools 中是否有 404、`import failed` 或 `could not read the active skin from the host`；检查安装目录完整性；完全重启 |
| 皮肤列表提示“插件管理器暂不可用，请稍后重试”（503） | `pluginManager.listBundles()` 暂时失败 | 稍后点击“重试”或完全重启 DSH；检查 DSH 插件管理器日志与 profile 锁文件是否损坏 |
| 切换/卸载返回 409 或提示重复 id | 多个皮肤共享同一 `id`，或 `stop-profile`/版本不兼容/不可移除等业务错误 | 从卡片重试时会自动带 `package`；确认已完全退出 DSH 后重试；按页面中文错误处理，不要只刷新页面 |
| 导入皮肤返回 400 | 目录不存在/非绝对路径、包名非法、`skin.json` 非对象、`dsh.bundle.patch` 缺失或指向不存在的文件、导入了管理器自身包 | 修正皮肤包结构后重试；确认 `package.json.name` 为合法 npm 包名且 `dsh.bundle.patch` 指向包内真实文件 |
| 请求或预览返回 413 | POST JSON 超过 64 KiB，或预览图超过 8 MiB | 缩小请求体或预览图（建议 webp 压缩）；检查是否误选了超大 PNG 作为预览 |
| 预览返回 415/404 | 预览扩展名不受支持（支持 png/jpg/jpeg/webp/gif/svg）或文件缺失/路径逃逸 | 在 `skin.json.preview` 中使用受支持的相对路径并确认文件存在 |
| 切换成功但重启后仍是官方/旧皮肤 | Host 持久化 `active` 被其他操作覆盖，或 `persisted:false`（状态文件写入失败）；或只刷新了页面 | 完全退出 DSH 再打开；检查 `silver-wolf-manager-state.json` 是否可写；在“设置 → 皮肤”重新选择并观察 `restartRequired` 提示 |
| 设置页、侧栏或新组件仍为官方灰黑色 | 皮肤 token 被官方或其他样式覆盖，或 DSH 新版本改了哈希类名 | 当前版本基准为 0.4.0-rc.1；确认 `skin.css` token 规则为 `html body[data-dsh-silver-wolf]`；如仍未覆盖，记录组件截图/类名/新 token 并按 SELECTORS 审计补规则 |
| 菜单（如选择模型）半透明 | 旧版本未覆盖菜单表面 token，或第三方样式覆盖 | 使用 2.1.0 并完整重启；菜单表面应为实色、无 backdrop-filter；确认 `--dsw-menu-surface-fill` 与 `--dsw-specific-menu` 未被覆盖 |
| 浅色外观下上下文侧栏仍是白色 | 外部插件按 `data-ds-dark-theme` 选色 | 当前版本强制保留 `data-ds-dark-theme`；确认 body 同时存在 `data-ds-dark-theme` 和 `data-dsh-silver-wolf`；仍异常时检查外部插件是否在独立窗口/canvas |
| 左上角“应用/编辑”按钮仍是灰色或圆角 | 样式注入失败，或不是 Windows Desktop 环境 | Windows 顶部按钮样式自 1.3.5 引入并在 2.1.0 保留，需完整重启；**点击后的系统原生菜单弹层**仍由 Windows 绘制，CSS 无法修改 |
| 顶部“应用/编辑”下方出现一条没有网格的色带 | 0.4.0 插件管理页粘性标题遮罩选择器未命中 | 使用 2.1.0；规则为 `.V7pFBG_pageBar:is([data-plugin-bar], [data-natural])::before`（同时兼容 `data-natural`），在遮罩上补齐 4px 网格 |
| 骇入大窗口/小窗口不出现 | 调校中关闭了 `hackEnabled`、未处于工作状态、不是当前使用皮肤，或页面仍在旧 bundle | 在“设置 → 皮肤 → 银狼 · 主题调校 → 骇入窗口”确认开关；确认当前使用银狼并完全重启；大窗口只在工作状态出现 |
| 小窗口一直显示“运行中…” | 未配对的工具调用（无结果事件）或极旧版本 | 2.1.0 下无 `callId` 的调用 1.4 秒自动转 `done`，运行中最多 3 个，`turn/end` 会结算全部 running；若仍卡住可点「清空小窗口」或检查是否加载了旧包 |
| 小窗口显示“失败×”但没有错误详情 | 工具返回 `isError: true` 或事件带 `error` | 这是预期三态显示；详情请看会话中的工具结果，装饰小窗不展示错误正文 |
| 小窗口不是长方形/尺寸异常 | 旧版本 CSS 选择器前缀重复导致 `.swh-window` 规则失效 | 使用 2.1.0；当前宽度为 `min(300px, 68vw)`，关闭按钮 24×24，检查样式是否完整加载 |
| 拖动窗口时把图标拖出页面，或出现文件拖放遮罩 | 旧版本 `<img>` 未禁用原生拖拽 | 使用 2.1.0；窗口图标设置 `draggable="false"` 且 `pointer-events:none` |
| 运行命令时拖动窗口卡顿 | 旧版本拖动过程中反复读取布局 | 使用 2.1.0；拖动按 rAF 合并并只写 transform，小窗正文不接收指针事件 |
| 点击小窗没有关闭 / 点哪里都能拖 | 只有小窗标题栏可拖动与点击关闭；非 running 时点击标题栏才关闭 | 点击右上角关闭按钮（始终可关闭），或等状态转为 done/error 后点击标题栏；running 时点击标题栏不会关闭 |
| 提问步骤时小窗口没有收起 | `uiSession:sessionStatus` 服务不可用且事件名不匹配，或仍在旧版本 | 使用 2.1.0；确认 `exports.inject` 含 `uiSession` 与 `uiSession:sessionStatus`；查看浏览器控制台的 `[silver-wolf]` 日志 |
| 调整小窗口上限无效/数字框输入被重置 | 未当前使用银狼；或输入非法/为空；数字框只在失焦/Enter 提交 | 切换到银狼；输入 1–40 后按 Enter 或移开焦点；滑杆与数字框都需 `hackEnabled` 开启 |
| 小窗口上限已调大但没有更多同时窗口 | 运行中小窗最多 3 个是独立规则；`hackMaxWindows` 控制的是同时在场的总窗口数 | 这是设计行为；完成/失败的状态窗口会保留在场，直到被新窗口 FIFO 挤出或手动清空 |
| GitHub 安装失败 | pnpm git 依赖策略限制 | 临时按第 2 节调整 `blockExoticSubdeps`；或改用 npm/本地 tgz |
| DSH 启动报 `Unexpected token '﻿'` / JSON 解析失败 | profile 的 JSON 被写成 UTF-8 BOM | 用支持无 BOM 的编辑器/Python/Node 把 `package.json`、patch、lock 相关文件转成 UTF-8 无 BOM；不要用旧 PowerShell 5.1 的 `Set-Content -Encoding UTF8` 直接重写 |
| `npm pack` 里出现旧 PNG/原图或缺少 webp | 使用了旧版 `files` 白名单或旧缓存 | 使用 2.1.0 的 `package.json`；`npm pack --dry-run --json` 应只有 20 个文件，包含 `assets/silver-wolf-chat.webp` 与 `preview/*.webp`，不含 `assets/original/` 与旧 PNG |
| 升级后 npm 包内容与预期不一致 | tarball 由旧文件缓存或未重新打包 | 检查 `npm pack --dry-run` 文件列表；以 `package.json` 的 `files` 白名单为准 |

## 8. 卸载、清理与本地数据

### 卸载插件

1. 打开 **设置 → 皮肤**，点击“恢复官方”。
2. 打开 **设置 → 插件**，禁用或卸载 `dsh-skin-silver-wolf-topic`。
3. **完全退出 DSH** 再重新打开，确认设置中不再出现皮肤分区。

管理器页面随宿主包一起被卸载；如果只想暂时关闭视觉层，使用“恢复官方”即可，不必卸载包。

### 清理本地偏好

皮肤只写浏览器 `localStorage`；当前激活皮肤另由 Host 写入 profile 文件：

- `dsh.skin-settings.v1`：JSON，`silver-wolf` 切片的主题调校偏好：

  ```json
  {
    "silver-wolf": {
      "accent": "silver",
      "motion": "full",
      "wallpaperEnabled": true,
      "wallpaperOpacity": 19,
      "wallpaperPosition": "center",
      "hackEnabled": true,
      "hackMaxWindows": 18
    }
  }
  ```

- 事件 `dsh:skin-setting-change`：`detail` 形如 `{ skinId: 'silver-wolf', key, value, settings }`；
- 事件 `dsh:silver-wolf-command`：`detail` 形如 `{ command: 'hack-clear' }`；
- `dsh.skin-manager.active.v1`：`localStorage` 中的当前激活皮肤 id 缓存，默认 `silver-wolf`，`official` 表示关闭视觉层；
- `%USERPROFILE%\.dsh\profiles\desktop\silver-wolf-manager-state.json`：Host 持久化的 `{ version, active, updatedAt }`，是当前选择的权威来源。

如需重置，在“设置 → 皮肤”恢复官方后再重新选择，或用开发者工具删除上述 `localStorage` 键后重启；如需同时重置 Host 持久化选择，完全退出 DSH 后删除 `silver-wolf-manager-state.json`，再重新打开 DSH 并重新选择。皮肤不会写入会话内容或上传本地数据。

## 9. 安全与权限说明

- `/api/skin-manager/*` 仅接受 owner peer（`peer.principal.kind === 'owner'`，否则 `403`）；`Origin` 存在时校验其 host 与请求 `Host` 一致且协议匹配当前 HTTP/HTTPS 连接（含协议，跨源/畸形/端口或主机名不符均 `403`；缺失 `Origin` 放行）。
- POST JSON 请求体必须是非空对象，上限 64 KiB（`413`）；畸形 JSON/空体/非对象 `400`。
- 预览按 `package` 直读并校验 `realpath` 不逃逸包根，只允许相对路径和受支持图片扩展名，8 MiB 上限，带 ETag/304 与 `private, max-age=60`；SVG 预览附加 `Content-Security-Policy: default-src 'none'; sandbox`。
- 导入用 `realpath` 解析真实目录，校验合法包名、`skin.json` 为对象、`dsh.bundle.patch` 为非空字符串且文件真实存在，并禁止导入/卸载管理器自身包。
- 切换与卸载有失败回滚，所有写操作串行执行；`activate` 先启用目标再禁用其它，避免中途留下无皮肤状态；卸载失败会恢复启用。
- 资产路由 `/skin-assets/silver-wolf/*` 不做同源校验，只以只读白名单提供 6 个文件（CSS、webp 壁纸、徽章、图标、两个骇入图标）；不提供 `assets/original/*`、旧 PNG、`package.json`，也不从请求 URL 推导任意路径；畸形 URI 返回 `400`；带 `?v=` 的响应标记为 `public, max-age=31536000, immutable`，否则 `no-cache`。
- 皮肤页面是 DSH 设置分区的一部分，使用 DSH 自身的 pluginManager 与 WebServer 扩展点，不直接改写第三方插件文件；`assets/` 与预览图的权利状态不属于 MIT 代码许可，详见 [ASSETS.md](ASSETS.md)，公开分发前请确认素材授权。

## 10. 维护者发布清单

```sh
# 语法检查
node --check lib/index.js
node --check lib/client.js

# 查看会进入 tarball 的文件（应包含 lib、skin.css、皮肤清单、webp 资产、webp 预览、文档；当前 20 个文件）
npm pack --dry-run --json

# 打包到仓库外的 dist 目录（按需调整路径）
npm pack --pack-destination ../dist

# 运行回归测试（只依赖 Node 内置模块，不读写已安装副本；在仓库根目录执行）
node --test tests/*.test.mjs
```

测试位于仓库根目录的 `tests/`（不在 `files` 白名单内，不随 npm 包）；若 `tests/README.md` 的命令有更新，以 `tests/README.md` 为准。

发布前逐项确认：

1. `package.json` 的 `version`（2.1.0）与 `engines.dsh`、`lib/client.js` 的 `VERSION` 同步更新；
2. `skin.json` 的 `dshCompatibility` 更新为 `0.4.0rc1`（对应验证基准 0.4.0-rc.1），`modes` 为 `["dark"]`；`preview.dark` 指向 `preview/dark.webp`；
3. `CHANGELOG.md` 记录本版本变更与验证过的 DSH 版本并更新版本速查表；
4. `README.md`、`INSTALL.md`、`SELECTORS.md`、`ASSETS.md` 的版本、安装方式、选择器、资产与权限说明保持同步；
5. `screenshots.json` 指向 `preview/dark.webp` 与 `preview/hack-windows.webp`；`package.json.files` 不包含 `assets/original/*` 与旧 PNG；
6. 计算新 `.tgz` 的 SHA256 并更新 `dist/SHA256SUMS.txt`（若仓库使用该文件）；
7. 在 profile 完整重启后验证安装；发布 npm 前确认拥有发布权限并处理素材授权问题；
8. 不要自动执行 `git push` 或 `npm publish`，由维护者确认后执行。

相关链接：

- [README.md](README.md)：功能概览、使用、本地数据与许可说明
- [SELECTORS.md](SELECTORS.md)：选择器、令牌、兼容基准与审计方法
- [CHANGELOG.md](CHANGELOG.md)：逐版本变更记录
- [ASSETS.md](ASSETS.md)：素材来源与权利状态
