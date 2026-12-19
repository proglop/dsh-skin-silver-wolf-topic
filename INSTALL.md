# 安装、升级与故障排查指南

本指南面向 **DSH Desktop** 用户，覆盖从零安装银狼皮肤、验证安装、在设置页管理多皮肤、升级、回滚和排查常见问题。当前版本为 **2.0.3**，验证基准是 **DSH Desktop 0.3.0-rc.4**；同时保留旧版本的选择器与服务回退。

> 本包是**单包交付**：视觉皮肤（`ui-skin-silver-wolf`）和内置多皮肤管理器（设置 → 皮肤）都在同一个 `dsh-skin-silver-wolf-topic` 包里。不要另外安装旧的 `dsh-skin-manager`。

## 1. 前置条件

- **DSH Desktop**：推荐 0.3.0-rc.4。当前代码保留 0.3.0-rc.2/rc.3、0.2.1-rc.5、0.2.2-rc.1/rc.3/rc.5 的旧 CSS module 哈希和服务路径回退，但旧版本没有逐个实机启动验证。
- **网络**：npm、GitHub 方式需要能访问相应源；离线安装使用本地 `.tgz` 或解包目录。
- **运行环境**：由桌面端管理 profile，不要直接使用 `dsh plugin --profile desktop add ...` 命令；Desktop 是 Electron 保留 profile，该命令会被拒绝。
- **旧管理器**：如果曾经安装过 `dsh-skin-manager`，请先在插件管理器里卸载或禁用它，避免出现重复的“皮肤”设置分区。新管理器由本包自带。
- **外观**：皮肤是蓝紫深色主题；DSH 本身切换到浅色外观时，皮肤仍使用同一套深色配色与深色兜底。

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

1. 找到仓库 `dist/` 下最新的 `dsh-skin-silver-wolf-topic-<版本>.tgz`（当前为 2.0.3）。
2. 打开 DSH 的**安装第三方插件**入口，选择该 `.tgz`；或解包后选择**包含 `package.json` 的目录**。
3. 安装结束后**完全退出 DSH**再重新打开。

本地安装适合测试尚未发布的修改；每次修改源码后都要重新打包、重新安装，仓库中的文件不会自动同步到 profile。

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
preview/
```

### 3.2 版本与兼容性检查

在 PowerShell 或 cmd 中执行（需要本机有 Node）：

```sh
node -p "require(process.env.USERPROFILE + '/.dsh/profiles/desktop/node_modules/dsh-skin-silver-wolf-topic/package.json').version"
node -p "require(process.env.USERPROFILE + '/.dsh/profiles/desktop/node_modules/dsh-skin-silver-wolf-topic/skin.json').dshCompatibility"
```

预期分别输出当前包版本（2.0.3）和 `0.3.0rc4`。也可以检查客户端版本：

```sh
node -e "const p=require('fs').readFileSync(process.env.USERPROFILE + '/.dsh/profiles/desktop/node_modules/dsh-skin-silver-wolf-topic/lib/client.js','utf8'); console.log(p.match(/const VERSION = '([^']+)'/)[1])"
```

预期输出 `2.0.3`。如果 `package.json` 存在但 `lib/`、`assets/` 缺失，说明安装目录不完整，请按第 6.2 节恢复。

### 3.3 在 DSH 中确认

1. 完全退出并重启 DSH。
2. 打开 **设置 → 皮肤**。正常情况下会看到：
   - 官方外观卡片；
   - “银狼 · 像素骇入”卡片（显示版本、预览、“使用/当前使用”按钮）；
   - 银狼骇入小窗口上限设置（1–40，默认 18）。
3. 打开 **设置 → 插件**，确认 `dsh-skin-silver-wolf-topic` 已安装并启用，且没有旧的 `dsh-skin-manager` 行。
4. 观察主界面是否出现蓝紫像素网格、侧栏与输入器的直角/切角样式、品牌行 `SW // VIP` 标记。
5. 进入一个工作会话，确认中央出现“银狼工作中”大窗口，工具调用时出现小窗口。

### 3.4 相关文件与日志

- 插件管理日志：`%USERPROFILE%\.dsh\profiles\desktop\.plugin-manager\logs\operation-*\pnpm.log`（路径以实际 profile 和操作目录为准）。
- 客户端/主进程崩溃日志：`%APPDATA%\@deepseek-ai\dsh-desktop\logs\`。
- 如果重启失败，优先查看日志中是否有 `Unexpected token`（JSON 文件 BOM）、`ERR_PNPM_EPERM`（目录被占用）或 `import failed`。

## 4. 安装后的常规流程

1. **设置 → 皮肤**：确认当前“银狼 · 像素骇入”处于使用状态；点击“预览”可查看效果。
2. **恢复官方**：点击“恢复官方”；皮肤视觉层和骇入窗口关闭，但皮肤管理器页面保留。
3. **调整小窗口上限**：在“设置 → 皮肤 → 银狼 · 骇入小窗口”输入 1–40 的数字，修改会立即生效并保存到 localStorage；不需要重启。
4. **壁纸**：聊天区中央银狼壁纸会随聊天区和窗口宽度自适应缩放，不再提供手动宽度滑杆。
5. **骇入窗口**：
   - 大窗口：工作状态显示在桌面中央，可拖动，非工作状态移到视口外；标题为“银狼工作中”。
   - 小窗口：工具调用时弹出，显示调用名和绿色“已完成√”，可拖动；右上角有 `×`，点击小窗口本机也可关闭。
   - 提问/计划确认：进入需要用户回答的步骤时，小窗口全部关闭，大窗口显示“问你点事，回答我就行”；回答完成后恢复。
6. **重启时机**：皮肤切换、导入、卸载、安装新版本后，如果页面提示重启，要求**完全退出 DSH** 再打开，不只是刷新页面。

## 5. 管理器中各操作的具体行为

| 操作 | 用户看到的行为 | 底层行为与注意点 |
|---|---|---|
| 列表 | “设置 → 皮肤”列出所有带 `skin.json` 的已安装皮肤及官方外观 | 扫描当前 profile 的 `node_modules`（包含 scoped 包与链接目录），再与 `pluginManager.listBundles()` 的启用/可移除状态合并 |
| 预览 | 点击“预览”弹出效果图 | Host 只允许 `skin.json` 中声明、位于皮肤包内的相对路径；不提供任意文件读取 |
| 切换 | 点击“使用”；活动 id 写入 `dsh.skin-manager.active.v1`，页面按提示重新载入 | Host 启用目标 bundle、保持管理器宿主包启用、关闭其他受管皮肤 bundle；需要重启时返回 `restartRequired` |
| 恢复官方 | 点击“恢复官方” | `active=official`：视觉层跳过，所有非管理器皮肤 bundle 关闭；管理器页面仍然可用 |
| 导入本地皮肤 | 点击“导入本地皮肤”并选择目录 | 目录必须是绝对路径，含 `package.json`、`skin.json`，且 `package.json` 声明 `dsh.bundle.patch`；使用 `installBundle(directory, { enabled: false })` 安装但不自动启用；不能导入管理器自身包 |
| 卸载皮肤 | 选中皮肤后确认卸载 | 先关闭启用的 bundle，再调用 `removeBundle`；不能卸载管理器自身；不可移除的皮肤会拒绝操作 |
| 小窗口上限 | 输入 1–40 并保存 | 写入 `dsh.skin-settings.v1` 的 `silver-wolf.hackMaxWindows`，并派发 `dsh:skin-setting-change`；超出范围会被夹到边界值 |

所有管理器路由只接受同源请求；POST JSON 请求体上限 64 KiB；失败时返回 JSON `{ error }`，界面会显示错误信息。

## 6. 升级、回滚与恢复

### 6.1 正常升级

1. 在插件管理器安装新版本包（npm、GitHub 或新的 `.tgz`）。
2. **完全退出 DSH** 再重新打开。
3. 回到 **设置 → 皮肤** 确认版本号与效果。
4. 发布包里版本号、`skin.json` 兼容性和客户端 `VERSION` 应一致；如果界面显示的版本与实际不一致，检查 profile 是否加载了旧目录或旧缓存。

### 6.2 升级后皮肤失效、目录缺文件（pnpm EPERM）

典型现象：

- DSH 升级后皮肤突然不起作用；
- profile 的 `node_modules\dsh-skin-silver-wolf-topic` 目录存在，但只剩部分文件（例如有 `skin.json`/`skin.css`，却没有 `package.json`、`lib/`、`assets/`）；
- 插件管理器操作日志中出现类似：

  ```text
  [ERR_PNPM_EPERM] ... rename '...\dsh-skin-silver-wolf-topic\_tmp_...' -> '...\dsh-skin-silver-wolf-topic'
  ```

  原因是旧的加载进程占用了目录，pnpm 无法原子替换。

恢复方法（在完全关闭 DSH 后由有经验的用户/维护者执行）：

1. 备份整个 profile 的 `package.json`、`cordis.patch.yml`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`。
2. 关闭所有 DSH 进程，确认 `node_modules\dsh-skin-silver-wolf-topic` 不再被占用。
3. 用完整的新版本包重新安装，或解包后把完整包目录复制到 profile 的 `node_modules\dsh-skin-silver-wolf-topic`。
4. 确保 profile `package.json` 的依赖指向完整包路径/版本，锁文件也同步更新；**写入 JSON 必须使用 UTF-8 无 BOM**（PowerShell 的 `Set-Content -Encoding UTF8` 在旧版本会写 BOM，DSH 的 `JSON.parse` 会报 `Unexpected token` 而启动失败）。
5. 重新启动 DSH，进入“设置 → 皮肤”确认 2.0.3 已加载。

### 6.3 回滚

- 保留旧版本的 `.tgz`（例如 `dist/dsh-skin-silver-wolf-topic-2.0.2.tgz`）和 profile 的备份目录即可回滚。
- 回滚时重新安装旧 `.tgz`，同步 profile 依赖并完整重启 DSH。
- 回滚不会自动恢复所有历史 `localStorage` 设置；需要时按第 8 节手动清理。

## 7. 故障排查

| 现象 | 可能原因 | 处理 |
|---|---|---|
| 设置里没有“皮肤” | 包未启用/未完整加载，或旧 `dsh-skin-manager` 冲突 | 确认 package 安装完整且已启用；移除旧管理器；完全退出 DSH 再打开 |
| 皮肤完全不生效 | DSH 升级后客户端 import 失败、安装目录缺文件、或页面未重新加载 | 查看 `logs\crash-*-web-boot.log` / DevTools 中是否有 404 或 `import failed`；检查安装目录完整性；完全重启 |
| 设置页、侧栏或新组件仍为官方灰黑色 | 皮肤 token 被官方 `body[data-ds-dark-theme]` 覆盖，或 DSH 新版本改了哈希类名 | 使用 2.0.3+；确认 `skin.css` token 规则为 `html body[data-dsh-silver-wolf]`；如仍未覆盖，记录组件截图/类名并按 SELECTORS 补规则 |
| 菜单（如选择模型）半透明 | 旧版本未覆盖菜单表面 token | 使用 1.1.3+ 并完整重启；菜单表面应为实色、无 backdrop-filter |
| 浅色外观下上下文侧栏仍是白色 | 外部插件按 `data-ds-dark-theme` 选色，旧版本未强制深色 | 使用 1.1.4+；确认 body 存在 `data-ds-dark-theme` 和 `data-dsh-silver-wolf`；仍异常时检查外部插件是否在独立窗口/canvas |
| 左上角“应用/编辑”按钮仍是灰色或圆角 | 旧版本未注入 preload shadow root 样式 | 使用 2.0.0+ 并完整重启；**点击后的系统原生菜单弹层**仍由 Windows 绘制，CSS 无法修改 |
| 顶部“应用/编辑”下方出现一条没有网格的色带 | 0.3.0 插件页粘性标题遮罩 `V7pFBG_pageBar[data-natural]::before` 未覆盖 | 使用 1.3.6+；该规则在皮肤样式末尾补齐 4px 网格 |
| 骇入大窗口/小窗口不出现 | 未处于工作状态、皮肤不是当前使用、或页面仍在旧 bundle | 确认当前使用银狼并重启；大窗口只在工作状态出现；小窗口在工具调用时生成 |
| 小窗口不是长方形/尺寸异常 | 旧版本 CSS 选择器前缀重复导致 `.swh-window` 规则失效 | 使用 1.2.7+；检查样式是否完整加载 |
| 拖动窗口时把图标拖出页面，/出现文件拖放遮罩 | `<img>` 未禁用原生拖拽 | 使用 1.2.9+；窗口图标应设置 `draggable="false"` 且不接收指针事件 |
| 运行命令时拖动窗口卡顿 | 拖动过程中反复读取布局导致强制回流 | 使用 1.3.3+；拖动应合并到 rAF 并只写 transform |
| 提问步骤时小窗口没有收起 | 提问状态服务路径变化（0.2.x 与 0.3.0 不同）或 `uiSession` 未注入 | 使用 2.0.3；确认 `exports.inject` 含 `uiSession`，并检查浏览器控制台的服务可用性日志 |
| 设置中调整小窗口上限无效 | 旧版本、输入超出 1–40、或活动皮肤不是银狼 | 使用 1.2.9+；输入会被夹到 1–40；确认当前使用银狼 |
| 切换皮肤后界面没变 | bundle 切换通常需要完整重启；或只刷新了页面 | 完全退出 DSH 再打开；检查 profile bundle 列表 |
| GitHub 安装失败 | pnpm git 依赖策略限制 | 临时按第 2 节调整 `blockExoticSubdeps`；或改用 npm/本地 tgz |
| DSH 启动报 `Unexpected token '﻿'` / JSON 解析失败 | profile 的 JSON 被写成 UTF-8 BOM | 用支持无 BOM 的编辑器/Python/Node 把 `package.json`、patch、lock 相关文件转成 UTF-8 无 BOM；不要用旧 PowerShell 5.1 的 `Set-Content -Encoding UTF8` 直接重写 |
| 升级后 npm 包内容与预期不一致 | tarball 由旧文件缓存或未重新打包 | 检查 `npm pack --dry-run` 文件列表；以 `package.json` 的 `files` 白名单为准 |

## 8. 卸载、清理与本地数据

### 卸载插件

1. 打开 **设置 → 皮肤**，点击“恢复官方”。
2. 打开 **设置 → 插件**，禁用或卸载 `dsh-skin-silver-wolf-topic`。
3. **完全退出 DSH** 再重新打开，确认设置中不再出现皮肤分区。

管理器页面随宿主包一起被卸载；如果只想暂时关闭视觉层，使用“恢复官方”即可，不必卸载包。

### 清理本地偏好

皮肤只写浏览器 `localStorage`：

- `dsh.skin-manager.active.v1`：当前激活皮肤 id，默认 `silver-wolf`，`official` 表示关闭视觉层；
- `dsh.skin-settings.v1`：JSON，例如 `{ "silver-wolf": { "hackMaxWindows": 18 } }`；
- 事件 `dsh:skin-setting-change`：`detail` 形如 `{ skinId: 'silver-wolf', key: 'hackMaxWindows', value }`。

如需重置，在“设置 → 皮肤”恢复官方后再重新选择，或用开发者工具删除上述键后重启。皮肤不会写入会话内容或上传本地数据。

## 9. 安全与权限说明

- `/api/skin-manager/*` 路由做同源校验；JSON 请求体限制 64 KiB；预览图只允许皮肤包内相对路径，拒绝绝对路径和目录穿越。
- 管理器不能卸载/导入自身所在包；卸载其他皮肤前会先关闭启用的 bundle。
- 皮肤页面是 DSH 设置分区的一部分，使用 DSH 自身的 pluginManager 与 WebServer 扩展点，不直接改写第三方插件文件。
- `assets/` 与预览图的权利状态不属于 MIT 代码许可，详见 [ASSETS.md](ASSETS.md)。公开分发前请确认素材权利。

## 10. 维护者发布清单

```sh
# 语法检查
node --check lib/index.js
node --check lib/client.js

# 查看会进入 tarball 的文件（应包含 lib、skin.css、皮肤清单、文档、素材与预览）
npm pack --dry-run --json

# 打包到仓库外的 dist 目录（按需调整路径）
npm pack --pack-destination ../dist
```

发布前逐项确认：

1. `package.json` 的 `version`、`lib/client.js` 的 `VERSION`、`skin.json` 的 `dshCompatibility` 同步更新；
2. `CHANGELOG.md` 记录本版本变更与验证过的 DSH 版本；
3. `README.md`、`INSTALL.md`、`SELECTORS.md`、`ASSETS.md` 的版本、安装方式、限制与权限说明保持同步；
4. 计算新 `.tgz` 的 SHA256 并更新 `dist/SHA256SUMS.txt`（若仓库使用该文件）；
5. 在 profile 完整重启后验证安装；发布 npm 前确认拥有发布权限并处理素材授权问题；
6. 不要自动执行 `git push` 或 `npm publish`，由维护者确认后执行。

相关链接：

- [README.md](README.md)：功能概览、使用、本地数据与许可说明
- [SELECTORS.md](SELECTORS.md)：选择器、令牌、兼容基准与审计脚本
- [CHANGELOG.md](CHANGELOG.md)：逐版本变更记录
- [ASSETS.md](ASSETS.md)：素材来源与权利状态
