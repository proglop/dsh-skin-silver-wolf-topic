# 素材来源与权利说明

本文件说明 `dsh-skin-silver-wolf-topic` 2.1.0 的包内美术素材、图标、预览图与代码许可之间的关系。**代码与文档适用 MIT 许可；角色、截图、图像素材权利归原作者，不在 MIT 授权范围内。**

## 1. 快速结论

- **许可口径**：代码与文档（`package.json`、`cordis.patch.yml`、`skin.json`、`skin.css`、`lib/`、`*.md`）适用 MIT；角色、截图、图像素材权利归原作者，不在 MIT 授权范围内。
- **随 npm 包发布的视觉素材**：`assets/silver-wolf-chat.webp`、`assets/silver-wolf-badge.png`、`assets/icons/silver-wolf.png`、`assets/hack/` 两枚图标，以及 `preview/` 两张 WebP 预览图。
- **仅仓库存档、不入包**：旧聊天壁纸 PNG、旧预览 PNG、`assets/original/` 原始存档均不列入 `package.json.files`，也不再由 `skin.json` 声明引用。
- **公开分发前请先确认素材授权**：公开 GitHub、npm 包或本地安装包仍会分发随包图像与截图；如未取得相应授权，请改用私有分发，或在发布前移除素材并同步更新清单与代码引用。
- **体积**：2.0.x 的 npm 包约 6.39 MB；2.1.0 将随包大图转为 WebP、把存档移出发布列表后，`npm pack --dry-run` 约 648 KB。
- 银狼（Silver Wolf）角色及其原始官方素材的权利归 **HoYoverse / miHoYo** 及其各自权利人所有。本项目是粉丝制作的外观定制，与 HoYoverse、miHoYo、DeepSeek 官方均无隶属关系，也未获其背书。

## 2. 随包发布的素材

### 2.1 角色图片与图标

| 路径 | 规格 | 用途 | 状态 |
|---|---|---|---|
| `assets/silver-wolf-chat.webp` | 107,406 B，1160×1080，WebP（由原 PNG 以 q86 转码，画质已目检） | 聊天区中央壁纸（`.sw-wallpaper-frame`）；`skin.json.assets.wallpaper` | 随包发布；权利归原作者，不在 MIT 授权范围内 |
| `assets/silver-wolf-badge.png` | 13,166 B，176×200，PNG（alpha） | 头像角标（`.sw-avatar-pin`），实际显示约 14×16 CSS px；`skin.json.assets.badge`；与 `assets/original/silver-wolf-badge-original.png` 的 SHA-256 相同 | 随包发布；权利归原作者，不在 MIT 授权范围内 |
| `assets/icons/silver-wolf.png` | 16,719 B，256×256，PNG | 插件图标（`package.json.icon`、`skin.json.assets.pluginIcon`） | 随包发布；权利归原作者，不在 MIT 授权范围内 |
| `assets/hack/child_window_logo.png` | 5,961 B，108×120，PNG（alpha） | 银狼骇入小窗口居中图标，由客户端引用 | 随包发布；权利归原作者，不在 MIT 授权范围内 |
| `assets/hack/main_window_logo.svg` | 8,321 B，viewBox 108×120 | 银狼骇入大窗口左侧图标，由客户端引用；文件仅内嵌与 `child_window_logo.png` 相同的 PNG，不是矢量路径 | 随包发布；权利归原作者，不在 MIT 授权范围内 |

### 2.2 预览截图

| 路径 | 规格 | 用途与画面状态 | 状态 |
|---|---|---|---|
| `preview/dark.webp` | 237,252 B，1676×993，WebP | README 与皮肤管理器的界面预览；画面基本符合 2.0.x/2.1.0 默认外观 | 随包发布；截图权利归原作者，不在 MIT 授权范围内 |
| `preview/hack-windows.webp` | 193,014 B，1920×1080，WebP | README 与 `screenshots.json` 的银狼骇入窗口预览；画面为 **2.0.x 时期旧截图，内容已过时、待重拍**，当前文件是由旧 PNG 压缩得到的 WebP | 随包发布；截图权利归原作者，不在 MIT 授权范围内 |

`screenshots.json` 是预览路径索引，当前列出 `preview/dark.webp`、`preview/hack-windows.webp`；该索引本身不包含或改变素材授权。

### 2.3 未放入 `assets/` 的内容

- 皮肤样式、布局、管理器、骇入窗口的逻辑与文案：由 `lib/`、`skin.css`、`skin.json`、`package.json` 等代码/配置文件实现，适用 MIT。
- 第三方插件（例如本机的 `dsh-context`、`dsh-whale-widget` 等）的图标、组件与源码不属于本包；本皮肤不重写它们，也不对它们授予任何许可。
- DSH 官方应用本身及其商标、名称、界面素材归其权利人所有。

## 3. 仅仓库存档、不随 npm 包发布

| 路径 | 规格 | 归档说明 |
|---|---|---|
| `assets/silver-wolf-chat.png` | 1,477,444 B，1160×1080，PNG | `silver-wolf-chat.webp` 的原始 PNG；仅仓库存档，`package.json.files` 只列 WebP |
| `preview/dark.png` | 1,055,362 B，1676×993，PNG | 旧 PNG 预览；仅仓库存档，`skin.json.preview` 已指向 `preview/dark.webp` |
| `preview/hack-windows.png` | 842,076 B，1920×1080，PNG | 旧 PNG 预览；仅仓库存档，不随包发布 |
| `assets/original/silver-wolf-badge-original.png` | 13,166 B，176×200，PNG（alpha） | 徽章来源存档；与随包 `assets/silver-wolf-badge.png` 逐字节相同；仅仓库存档，已从 `skin.json.assets` 移除，不入包 |
| `assets/original/silver-wolf-scene-original.png` | 2,725,209 B，1920×1080，PNG | 壁纸原始素材存档，仅用于追溯来源；仅仓库存档，已从 `skin.json.assets` 移除，不入包 |

上述存档文件即便留在仓库中，也**不属于随 npm 包发布的素材**，其权利仍归原作者、不在 MIT 授权范围内。`assets/original/` 整个目录不进入 npm 包。

## 4. 使用边界

1. **本地外观定制**：本项目最初用于本地 DSH Desktop 的外观定制；是否公开分发，须先确认角色、截图与图像素材的授权。
2. **不要冒充开源素材**：不要把 `assets/` 或 `preview/` 中的图像、截图当作 MIT 素材，也不要将其作为独立素材包、图标包或商业素材资源再分发。
3. **公开仓库 / npm 包注意**：把本包公开推送到 GitHub 或发布到 npm，会一并公开随包图像和预览图。请在发布前确认素材授权；如未获授权，应使用私有分发或移除相关素材，并同步更新 `package.json` 的 `files`、`skin.json` 的 `assets`/`preview`、`screenshots.json`、README 与代码引用后再打包。
4. **二次创作**：如替换为自绘、已获授权或可自由使用的素材，请同步更新本文件、`README.md`、`LICENSE` 与相关路径，避免把原素材权利表述误用于新素材。

## 5. 与 MIT 的关系

仓库根目录 `LICENSE` 对**代码与文档**授予 MIT 许可；本文件与 `README.md` 的「许可与素材权利」是独立的权利声明，不因包内同时包含 `LICENSE` 而被覆盖。**角色、截图、图像素材权利归原作者，不在 MIT 授权范围内。**

`ASSETS.md` 自身作为文档适用 MIT（可自由复制、修改说明文字），但其中列举的图片、截图与 WebP 素材本身不因此获得 MIT 授权，二者是不同客体。

## 6. 权利与移除请求

银狼角色名称、形象与相关 IP 归 HoYoverse / miHoYo 及其各自权利人所有。若权利人或其授权代表认为本仓库/发布包中的素材使用不当，请通过仓库问题页面或维护者联系方式提出移除/替换请求；维护者应移除或替换相关素材，并检查 `package.json`、`skin.json`、`screenshots.json`、README 与本文件中的引用。

## 7. 维护者检查清单

发布或更新素材前请确认：

- [ ] 新素材是否来自有明确再分发/改编授权的来源，并已在公开分发前确认授权；
- [ ] 只有 `package.json.files` 列出的素材会随包发布，`assets/original/`、旧聊天 PNG 与旧预览 PNG 仍留在仓库但不入包；
- [ ] `assets/silver-wolf-chat.webp` 与 `preview/*.webp` 的尺寸、体积和路径与 `skin.json`、`screenshots.json` 一致；
- [ ] `preview/hack-windows.webp` 的旧画面说明是否仍然准确；重拍后同步更新预览文件、体积、本文件与 `screenshots.json`；
- [ ] `README.md`、`INSTALL.md`、`ASSETS.md` 与 `LICENSE` 的许可口径一致：代码与文档 MIT，角色、截图、图像素材不在 MIT 授权范围内；
- [ ] npm/GitHub 公开分发前已确认素材授权，或已移除不允许公开的文件。

相关链接：[README.md](README.md) ｜ [INSTALL.md](INSTALL.md) ｜ [LICENSE](LICENSE)
