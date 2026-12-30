# Changelog

## AI deployment guide — 2026-12-31

- Add `AGENTS.md`: AI-facing install/deploy guide for Windows & macOS, explanation of the gate automation approach, functions/selectors in `content.js`, workflow for adapting to new gate pages, troubleshooting and hard limits
- README (English and 简体中文) now includes a copy-paste prompt to ask an AI assistant to install the project, linking to `AGENTS.md`

## Installer helper — 2026-12-31

- Add `Install-Windows.bat` / `Install-Windows.ps1`: copies the extension to `%LOCALAPPDATA%\XGateSkipper\extension`, copies the path to clipboard, opens the default Chrome/Edge extensions page
- Add `Install-Mac.command` for macOS: copies to `~/Library/Application Support/XGateSkipper/extension`, uses `pbcopy`, opens Chrome/Edge extensions page
- Add `.gitattributes` for cross-platform line endings and executable `.command` mode
- Docs: explain the 3 browser-side clicks that cannot be automated (browser security forbids silent unpacked-extension installation)

## 2.1.1 — 2026-12-31

- 页面不提供现成帖子链接时，从 `@handle` / 输入框占位符识别账号并生成符合页面规则的链接（允许主页链接时填主页，其余生成 `/status/<snowflake>` 形态）
- 支持 `input[type=url]` 与 `#linkInput`
- 支持英文按钮文案：`Continue` / `Verify` / `Next` / `Follow` / `Enter` 等
- 修复主页链接（无 `/status/`）比较被归一为空字符串、导致误判“已填好”的问题
- 增加 `#followBtn`、`#enterBtn` 等显式入口支持
- 补充一批英文关注/确认按钮匹配

## 2.1.0 — 2026-12-31

- 通用状态机支持“任意一条 @handle 帖子/主页链接”型页面
- 英文 Continue 按钮识别
- 改进链接比较逻辑

## 2.0.0 — 2026-12-31

- 重写为通用状态机 content script，不再依赖单站点固定 ID
- 自动检测门禁并自动执行；保留右下角「⚡ 绕过验证」手动按钮
- 支持 open shadow DOM、MutationObserver 步骤切换、React/Vue 原生 setter
- 到邮箱/验证码步骤即停手，不碰邮箱验证
- `manifest.json` 使用 `world: "MAIN"`（Chrome/Edge 111+）
- 同步重建书签版

## 1.0.0 — 2026-12-31

- 初版：针对固定 `#gate-*` 门禁模板的自动核验 / 模拟关注点击 / 解锁工作台
- 提供 Chrome 扩展与书签版
