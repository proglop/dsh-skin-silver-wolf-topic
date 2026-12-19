# 素材来源与权利说明

本文件说明 `dsh-skin-silver-wolf-topic` 包内美术素材、图标、预览图与代码许可之间的关系。**代码和文档适用 MIT 许可；美术素材不在 MIT 许可范围内。**

## 1. 快速结论

- `assets/` 目录、`assets/original/` 原始存档、`preview/` 预览图：**保留所有权利，不授予任何许可**。
- 这些素材不是本仓库可再许可的原创开源资产；MIT 只覆盖代码与文档（`package.json`、`cordis.patch.yml`、`skin.json`、`skin.css`、`lib/`、`*.md`）。
- 将本仓库或 npm 包公开分发时，素材和预览图也会一并公开；如果缺少公开分发这些角色素材/截图的授权，请不要直接公开包含这些文件的包。可改用私有 registry/本地安装，或在发布前移除相关素材。
- 银狼（Silver Wolf）角色及其原始官方素材的权利归 **HoYoverse / miHoYo** 及其各自权利人所有。本项目是粉丝制作的外观定制，与 HoYoverse、miHoYo、DeepSeek 官方均无隶属关系，也未获其背书。

## 2. 素材清单

### 角色图片与图标

| 路径 | 用途 | 来源/状态 |
|---|---|---|
| `assets/silver-wolf-chat.png` | 聊天区中央壁纸（`.sw-wallpaper-frame`） | 基于官方素材提取、裁剪或描改，仅作本地外观定制；不在 MIT 范围内 |
| `assets/silver-wolf-badge.png` | 品牌行 `SW // VIP` / 头像相关装饰素材 | 同上 |
| `assets/icons/silver-wolf.png` | 插件图标（`package.json` 的 `icon`）与皮肤管理器列表图标 | 同上 |
| `assets/hack/main_window_logo.svg` | 银狼骇入大窗口左侧图标 | 为骇入窗口整理/风格化的本地素材；不在 MIT 范围内 |
| `assets/hack/child_window_logo.png` | 银狼骇入小窗口居中图标 | 同上 |
| `assets/original/silver-wolf-scene-original.png` | 壁纸原始素材存档 | 官方素材原始/未加工版本，仅用于追溯来源 |
| `assets/original/silver-wolf-badge-original.png` | 徽章原始素材存档 | 官方素材原始/未加工版本，仅用于追溯来源 |

### 预览截图

| 路径 | 用途 | 状态 |
|---|---|---|
| `preview/dark.png` | README 与皮肤管理器中的界面效果预览图 | 真实桌面截图，包含皮肤与角色素材；不在 MIT 范围内 |
| `preview/hack-windows.png` | README 与 `screenshots.json` 中的银狼骇入窗口效果图 | 真实桌面截图，包含大窗口与多个小窗口；不在 MIT 范围内 |

`screenshots.json` 只是截图路径索引（供列表/展示流程读取），不包含素材授权。

### 未放入 `assets/` 的内容

- 皮肤样式、布局、管理器、骇入窗口的逻辑与文案：由 `lib/`、`skin.css`、`skin.json`、`package.json` 等代码/配置文件实现，适用 MIT。
- 第三方插件（例如本机的 `dsh-context`、`dsh-whale-widget` 等）的图标、组件与源码不属于本包；本皮肤不重写它们，也不对它们授予任何许可。
- DSH 官方应用本身及其商标、名称、界面素材归其权利人所有。

## 3. 使用边界

1. **本地非商业定制**：本项目最初用于本地 DSH Desktop 的外观定制；素材仅随本地安装存在。
2. **不得单独再分发**：不要把 `assets/`、`assets/original/`、`preview/` 作为独立素材包、开源素材库、图标包或二次销售资源分发；不要声称这些图片是 MIT 开源素材。
3. **公开仓库 / npm 包注意**：如果包含上述素材的包被推到公开 GitHub 或发布到 npm，意味着素材和截图也会被公开下载。请在发布前确认权利要求；若没有明确授权，应使用私有分发或移除相关文件（并更新 `package.json` 的 `files` 与 `skin.json` 的 `assets`/`preview` 引用后再打包）。
4. **二次创作**：如替换为自绘、已获授权或可自由使用的素材，请同步更新本文件、`README.md` 与 `LICENSE` 中的说明，避免把原素材权利表述误用于新素材。

## 4. 与 MIT 的关系

仓库根目录 `LICENSE` 仅针对代码和文档授予 MIT 许可。`ASSETS.md` 与 `README.md` 的「许可与素材权利」是独立的权利声明，不因包内同时包含 `LICENSE` 而被覆盖。若两者在字面上产生歧义，以“美术素材/预览图不授予许可、保留所有权利”为准。

`ASSETS.md` 自身作为文档适用 MIT（可自由复制、修改说明文字），但其中**列举的图片文件本身**不因此获得 MIT 授权，二者是不同客体。

## 5. 权利与移除请求

银狼角色名称、形象与相关 IP 归 HoYoverse / miHoYo 所有。若权利人或其授权代表认为本仓库/发布包中的素材使用不当，请通过仓库问题页面或维护者联系方式提出移除/替换请求；维护者应移除或替换相关素材，并检查本地化预览、`skin.json`、`package.json` 与文档引用。

## 6. 维护者检查清单

发布或更新素材前请确认：

- [ ] 新素材是否来自有明确再分发/改编授权的来源；
- [ ] `assets/original/` 与 `assets/` 是否仍保持来源一致；
- [ ] `preview/dark.png`、`preview/hack-windows.png` 是否包含角色素材，是否仍符合权利声明；
- [ ] `README.md`、`INSTALL.md`、`ASSETS.md` 与 `package.json` 的 `license` 描述是否一致；
- [ ] npm/GitHub 公开分发前是否已获得所需授权，或已移除不允许公开的文件。

相关链接：[README.md](README.md) ｜ [INSTALL.md](INSTALL.md) ｜ [LICENSE](LICENSE)
