# AGENTS.md — 给 AI 的安装与适配指南 / AI Deployment & Adaptation Guide

> 这是写给 AI 编程助手 / Computer Use Agent 的操作手册。
> 当用户让你「下载/安装/部署这个 GitHub 项目」或「让这个扩展适配某个新的 X 门禁页面」时，按本文件执行。
> 用用户使用的语言回复。本文件用中文写，代码、选择器、命令保持原样。

## 0. 给用户复制的提示词

用户可以直接把下面这段话发给你：

```text
帮我下载并安装这个 GitHub 项目到我的电脑：
https://github.com/yudrizzle/x-gate-skipper

先读仓库里的 AGENTS.md 和 README，按里面的步骤操作。
需要我在浏览器里点击或确认的地方，直接告诉我。不要修改系统策略或强制安装。
```

目标：把扩展装到用户本机 Chrome/Edge（桌面版 111+），或让现有扩展适配一个新的前端门禁页面。

---

## 1. 硬性边界（先读，不可越界）

- 只做**浏览器前端 DOM 自动化**：自动填表、点击页面自己的按钮、等倒计时、触发页面自己的点击回调。
- **不**绕过 X OAuth/API 的真实关注校验；**不**绕过图形验证码、滑块、短信/邮箱验证码、支付、身份认证或账号安全验证。
- **不**真正自动关注、点赞、转发、评论或发帖；不要打开真实 X 关注页。
- **不**读取、上传或保存用户的 cookie、token、密码、邮箱验证码。
- **不**修改任何远端服务；**不**加入遥测、远程脚本、数据收集或混淆代码。
- **不**使用注册表/plist/企业策略（如 `ExtensionInstallForcelist`）静默强装扩展，也**不要**把浏览器变成“由组织管理”的状态。
- 到邮箱输入、验证码输入、“发送验证码”按钮或内容页**立即停手**。
- 如果站点真的由服务端核验（X OAuth/API 查关注关系、真实发帖/转发后服务端验证、验证码等），直接告诉用户**该站不在支持范围**，不要伪造或声称已绕过。

> 浏览器出于安全不允许脚本静默安装扩展。AI 可以把下载、复制文件、复制路径、打开扩展页都做好，但最后在浏览器里的「开发者模式 → 加载已解压的扩展程序 → 选择文件夹」必须由用户手动确认。不要谎称已经装好。

---

## 2. 部署流程（Windows / macOS）

### 2.1 前置条件

- Windows 10/11：PowerShell 5.1+；Google Chrome 或 Microsoft Edge 桌面版 111+。
- macOS：Chrome 或 Edge 桌面版 111+；Terminal。
- 本机有 `git` 最好；没有就用 ZIP 下载。

### 2.2 Windows

```powershell
$tmp = Join-Path $env:TEMP 'x-gate-skipper'
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
git clone --depth 1 https://github.com/yudrizzle/x-gate-skipper.git $tmp
powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $tmp 'Install-Windows.ps1')
```

没有 `git` 时用 ZIP：

```powershell
$zip = Join-Path $env:TEMP 'x-gate-skipper.zip'
$dst = Join-Path $env:TEMP 'x-gate-skipper-zip'
Invoke-WebRequest 'https://github.com/yudrizzle/x-gate-skipper/archive/refs/heads/main.zip' -OutFile $zip
if (Test-Path $dst) { Remove-Item $dst -Recurse -Force }
Expand-Archive -Path $zip -DestinationPath $dst -Force
$root = Join-Path $dst 'x-gate-skipper-main'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'Install-Windows.ps1')
```

`Install-Windows.ps1` 会：
1. 把扩展文件复制到 `%LOCALAPPDATA%\XGateSkipper\extension`；
2. 把该路径复制到剪贴板；
3. 打开默认浏览器（Chrome/Edge）的扩展管理页（`chrome://extensions` 或 `edge://extensions`；默认不是 Chromium 时改用已安装的 Edge/Chrome）。

它需要输入（或用户手动点一次）确认；如果用户自己双击，效果相同：双击 `Install-Windows.bat`。

### 2.3 macOS

```bash
tmp="$(mktemp -d)"
git clone --depth 1 https://github.com/yudrizzle/x-gate-skipper.git "$tmp/x-gate-skipper"
chmod +x "$tmp/x-gate-skipper/Install-Mac.command"
"$tmp/x-gate-skipper/Install-Mac.command"
```

没有 `git` 时用 ZIP：

```bash
zip="$TMPDIR/x-gate-skipper.zip"
dst="$TMPDIR/x-gate-skipper-zip"
curl -L -o "$zip" https://github.com/yudrizzle/x-gate-skipper/archive/refs/heads/main.zip
rm -rf "$dst" && mkdir -p "$dst"
unzip -o "$zip" -d "$dst"
chmod +x "$dst/x-gate-skipper-main/Install-Mac.command"
"$dst/x-gate-skipper-main/Install-Mac.command"
```

`Install-Mac.command` 会：
1. 把扩展复制到 `~/Library/Application Support/XGateSkipper/extension`；
2. 用 `pbcopy` 把路径复制到剪贴板；
3. 打开默认 Chrome/Edge 的扩展管理页（通过 AppleScript 读取默认 https 处理程序；默认不是 Chromium 时改用已安装的 Chrome/Edge）。

如果 macOS 提示未验证开发者：让用户右键 `Install-Mac.command` → 打开；如果提示没有执行权限：`chmod +x Install-Mac.command`。

### 2.4 浏览器里最后 3 步（必须让用户手动完成）

1. 在已打开的扩展管理页右上角打开 **开发者模式 / Developer mode**；
2. 点击 **加载已解压的扩展程序 / Load unpacked**；
3. 在文件夹选择框里粘贴扩展文件夹路径并选中它确认：
   - Windows：在地址栏按 `Ctrl+V` 粘贴，路径已自动复制到剪贴板；
   - macOS：按 `Cmd+Shift+G` 粘贴，再点选择。

扩展文件夹：

- Windows：`%LOCALAPPDATA%\XGateSkipper\extension`
- macOS：`~/Library/Application Support/XGateSkipper/extension`

选中的文件夹里必须直接有 `manifest.json`、`content.js`、`icons/`（如果进入后发现又套了一层文件夹，就再进去选那一层）。

### 2.5 验证是否成功

- 让用户刷新一个门禁页面（安装前已打开的页面必须刷新）。
- 右下角会出现 **⚡ 绕过验证** 按钮；强特征页面会自动执行并显示提示条。
- 或在扩展页确认“X Gate Skipper / 社交门禁一键绕过”已启用、无红色错误。
- 如果页面没有反应，让用户在 Console 执行：

```js
__SWGATE_BYPASS__.analyze()
__SWGATE_BYPASS__.lastResult
__SWGATE_BYPASS__.lastSteps
```

### 2.6 更新 / 卸载

- 更新：重新 clone 或 `git pull`，重新运行对应平台的 Install 脚本，然后在 `chrome://extensions` / `edge://extensions` 的扩展卡片上点 **重新加载 / Reload**。
- 卸载：在 `chrome://extensions` / `edge://extensions` 移除扩展；删除 `%LOCALAPPDATA%\XGateSkipper`（Windows）或 `~/Library/Application Support/XGateSkipper`（macOS）。

---

## 3. 绕过验证的原理（适配新站点前必须理解）

### 3.1 它不是什么

- **不是**反向代理、抓包改包、VPN、API 中转。
- **不是**破解真实 X 关注关系。
- **不是**验证码/邮箱验证码绕过。
- 它不拦截网络请求，也不修改服务器；它只在本地浏览器里**驱动页面自己的 JS 流程**。

### 3.2 这类前端门禁为什么能用

很多“X 任务墙”只做**前端自证**：

```text
核验链接（前端正则 / 固定帖子 ID 白名单）
   → 记录“点击了关注入口” + 时间戳
   → 等最短秒数
   → 用户点“我已关注”后写 localStorage / 发本地凭证
   → 解锁内容或进入下一流程
```

页面根本不检查你是否真的在 X 上关注了博主，只检查“按钮点了没、时间够不够、本地状态对不对”。所以脚本直接触发页面自己的点击回调、等够时间再点确认即可。

### 3.3 当前状态机流程（`content.js` 的 `runEngine`）

```text
循环（直到 maxRunMs）:
  ├─ 如果出现 email / OTP 输入或“发送验证码”按钮 → 成功，停手
  ├─ 找到链接输入框:
  │    ├─ 提取/生成页面要求的链接（见 3.4）
  │    ├─ 用原生 setter 填值并触发 input/change
  │    └─ 点“验证/核验/继续/Continue”按钮
  ├─ 找到关注入口:
  │    ├─ 在捕获阶段 preventDefault + 临时替换 window.open
  │    ├─ 触发页面自己的 click（不打开 X、不真正关注）
  │    └─ 等待 ≥ 5.6s，点“我已关注/允许准入/继续/Enter”
  │         └─ 若提示太快，每 1.6s 重试，最多 14 次
  └─ 解锁成功 / 跳转到内容页 → 成功
```

### 3.4 关键实现点（都在 `content.js`）

- `CFG`（文件顶部）：`autoRun`、`autoDelayMs`、`maxRunMs: 60000`、`followFirstTryMs: 5600`、`followConfirmGapMs: 1600`、`followMaxConfirmTries: 14`、`tickMs: 300`。
- `$all(selector, root)` / `$one`：支持 open shadow DOM 的查询。
- `pickLinkInput(scope)`：可见的 `input` / `textarea` / `contenteditable`；排除 hidden/checkbox/radio/submit/button/file/email/password/number/tel/search 等类型；按 id/name/placeholder/aria-label/周围文案打分。
- `canonicalFromHref(href)`：归一化 `x.com/<handle>/status/<id>`；`sameLinkValue(a,b)` 用于比较（特别注意：个人主页链接如 `https://x.com/<handle>` 不能被归一化成空字符串，否则会误判“已填好”）。
- `pickTaskLink(input, scope)`：
  1. 显式 `#gate-post-link` / `[data-post-url]` 等；
  2. 页面里的 X `status` 链接，按可见性、周围“打开帖子/指定帖子”等文案、是否与输入框同容器打分；
  3. 输入框里已有的合法链接；
  4. 页面文本里裸写的 X 链接；
  5. 没有现成链接时调用 `findRequiredHandle()`：从页面文本、`@handle`、输入框占位符里提取账号；若页面允许主页链接，返回 `https://x.com/<handle>`；否则返回 `https://x.com/<handle>/status/<snowflake>`（仅对前端格式校验有效）。
- `pickVerifyBtn(input, scope)`：显式 `#gate-verify-link-btn`、`#taskBtn`、`#wlLinkBtn`、`#continueBtn`；否则按 `VERIFY_RE` 文案匹配（中文：验证/核验/继续/下一步/解锁…；英文：Continue/Verify/Next/Unlock/Proceed/Submit/Confirm/Check/Enter…），并排除 `VERIFY_EXCLUDE_RE`（验证码/发送/重新/关注/打开/分享/paste/copy…）。
- `pickFollowTrigger(scope)`：
  - 显式 `#gate-follow-link`、`#followTaskBtn`、`#followBtn`；
  - 任意可见 `a[href*="intent/follow"]` 或 `intent/user`；
  - `a[href^="https://x.com/<handle>"]` 且文案含“关注/follow”；
  - 可见按钮文案匹配 `FOLLOW_TRIGGER_RE`（去关注/立即关注/关注 @xxx/Follow @xxx/Follow now/…）。
- `simulateFollowClick(el)`：捕获阶段 `preventDefault` + 临时替换 `window.open` 返回假窗口对象，只让页面自己的 click 回调执行，不跳转 X；1.5 秒后恢复。
- `pickFollowConfirmBtn(scope)`：显式 `#gate-complete-btn`、`#followDoneBtn`、`#enterBtn`；否则按 `FOLLOW_CONFIRM_RE` 匹配（我已关注/已关注/允许准入/进入/Continue/Enter/Unlock/Proceed/Start/I've followed…），排除验证码/发送/绑定/支付等。
- `emailStepVisible(scope)`：可见 email 输入、OTP 输入或“发送/获取/重新发送验证码”按钮之一出现即判定完成并停手。
- `isUnlocked()`：`#gate-unlocked-view` 可见 / `#workbench` 不含 `locked`；或页面可见成功文案且门禁控件消失。
- `findGateScope(el)`：从触发元素向上找“同时包含 follow 入口和 ≥2 个可点击控件的最小祖先”，避免同页多个门禁/表单串台。
- `runEngine()`：状态机主循环；填链接 → 点验证 → 触发关注 → 等待/确认 → 完成。
- `runBypass(source)`：`state.running` 防重入；成功/失败写 `state.lastResult` 并弹提示。
- `scheduleAuto()`：强特征页面自动执行一次；失败后只能手动点悬浮按钮重试。
- `state` 挂在 `window.__SWGATE_BYPASS__`，供 Console 调试。

---

## 4. 让扩展适配一个新门禁页面（AI 工作流）

### 第 1 步：判断门禁类型（先做，别急着改代码）

用浏览器/开发者工具观察并回答：

1. 页面要什么？
   - 指定某条帖子链接？（前端白名单 / 固定 ID）
   - 任意 `@handle` 的帖子或主页链接？（正则/格式校验）
   - 只要点关注？（链接步骤可跳过）
2. 点“验证/继续”时发生了什么？是纯前端跳到下一步，还是请求服务器校验？
3. “去关注”链接是什么？
   - `x.com/intent/follow?...` / `x.com/<handle>` 个人主页（通常前端自证）；
   - 真正 OAuth 授权或弹出 X 登录授权页？（不支持）
4. 点完关注后：是等秒数后点“我已关注/进入”，还是页面自动跳转？有没有提示“太快了”？
5. 网络面板里是否有 X API/OAuth 去查询关注关系、或提交真实发帖/转发记录？有 → **停止，不支持**。
6. 有没有验证码/滑块/iframe/closed shadow DOM？有 → 通常不支持。

**支持范围**：页面只检查链接格式/固定 ID、点击记录、等待时间、本地状态。  
**不支持**：X OAuth/API 真实校验、服务端验证真实发帖/转发/点赞、验证码、短信/邮箱 OTP、支付、身份认证、iframe 内门禁、closed shadow DOM、Firefox/Safari/移动端。

### 第 2 步：先用现有调试工具看识别结果

在门禁页 Console：

```js
__SWGATE_BYPASS__.analyze()    // 看 strong/weak、input/verify/link/trigger/confirm 识别情况
__SWGATE_BYPASS__.run()        // 手动跑一次
__SWGATE_BYPASS__.lastResult   // { ok, how, error, steps }
__SWGATE_BYPASS__.lastSteps    // 最近执行到哪一步
```

常见定位：

- `input:false` → 输入框识别不到：看 `pickLinkInput`、`LINK_INPUT_META_RE`、`BAD_INPUT_TYPES`。
- `input:true, verify:false` → 按钮文案/ID 不匹配：在 `VERIFY_RE` 加词，或把按钮 ID 加进 `pickVerifyBtn` 的显式列表。
- `link:false` → 页面没提供链接 / `@handle` 提取不到：看 `pickTaskLink`、`findRequiredHandle`、`profileAllowed/wantsAny` 规则。
- `trigger:false` → 关注入口不匹配：在 `FOLLOW_TRIGGER_RE` 加词，或把元素选择器加进 `pickFollowTrigger` 的显式列表。
- `confirm:false` → “我已关注/进入/Continue”按钮没匹配：改 `FOLLOW_CONFIRM_RE` 或显式列表。
- `超时未通过` 且 `steps` 只到 `fill-link` / `click-verify` → 验证按钮没切到下一步，或需要等更久/站点在严格校验。
- `click-follow` 后超时 → 可能页面要求更长等待或真实校验；可先调大 `followConfirmGapMs`/`followMaxConfirmTries` 测试；若仍不行，按不支持处理。

### 第 3 步：修改代码（保持状态机不变，做最小适配）

1. **同结构，只是 ID/文案不同**：优先加选择器/正则，不要把站点写死在 `runEngine` 里。
   - 选择器：加入 `pickLinkInput` / `pickTaskLink` / `pickVerifyBtn` / `pickFollowTrigger` / `pickFollowConfirmBtn` 的显式 `$all(...)` 列表或 `pickTaskLink` 里的 `#gate-post-link` 列表。
   - 中文/英文按钮词：扩展 `VERIFY_RE`、`VERIFY_EXCLUDE_RE`、`FOLLOW_TRIGGER_RE`、`FOLLOW_CONFIRM_RE`。
2. **链接规则不同**：
   - 若页面接受主页链接但当前误填/拒绝：检查 `profileAllowed` 正则（主页链接/主页也行/profile link/homepage）与 `pickTaskLink` 的返回顺序。
   - 若页面只接受指定账号的“任意帖子”，且无现成链接：`findRequiredHandle()` 会从 `@handle`/占位符拿 handle；必要时调整 `looksLikeXHandle` 的保留词。
   - 如果页面服务端还校验帖子真实存在/属于指定账号：脚本生成的占位链接过不了，**不要伪造真实帖子**，告知用户该站不支持。
3. **关注入口不同**：
   - 是个人主页 `https://x.com/<handle>` + 关注文案：已由 `pickFollowTrigger` 中的 `a2` 分支覆盖；若结构不同，加入显式选择器（如 `#yourFollowBtn`）。
   - 需要点击的是 `div`/`span` 而非 `<button>/<a>`：可给元素加 `role="button"` 兼容或在显式列表里选取；`fireClick` 用 `el.click()` + MouseEvent 兜底。
4. **等待时间/流程不同**：
   - 若最少等待 >5.6s：调大 `CFG.followFirstTryMs` 或 `followMaxConfirmTries`；如果页面按钮在就绪前是 `disabled`，现有循环会继续重试直到 `confirmTries` 用完；确保最大尝试时间覆盖页面倒计时。
   - 若关注后没有确认按钮而是自动跳转：`runEngine` 会继续轮询，直到 `emailStepVisible` / `isUnlocked` 或超时；必要时增加新的成功判定。
   - 若是完全不同的多步流程：在 `runEngine` 中增加一个分支（例如 step kind），不要破坏已有的填链接/关注/等待逻辑。
5. **框架兼容**：保持 `setValueOn` 的原生 setter + input/change 事件；若站点用自定义组件，可在 `setValueOn` 内兼容 `contenteditable` 或补事件。
6. **动态 DOM / Shadow DOM**：`$all` 已遍历 open shadow root；closed shadow DOM 无法访问，告知用户不支持。页面在 iframe 内时当前 `all_frames: false`，告知用户不支持或单独实现并测试。

**不要做**：真实关注/转发/点赞/发帖、盗用 cookie、绕过 OTP/CAPTCHA、用 X API 校验真实关系、注册/养号/刷量、修改站点返回的加密协议或伪造后端凭证。

### 第 4 步：构建与验证

```bash
node --check content.js
node build-bookmarklet.js
```

- 改完 `content.js` 后重建书签版；更新 `manifest.json` 版本号（semver）和 `CHANGELOG.md`。
- 在 `chrome://extensions` / `edge://extensions` 点扩展卡片上的 **重新加载 / Reload**，然后刷新门禁页面重试。
- 验证清单：
  - 链接步骤自动填入并进入下一步；
  - 关注步骤触发但不打开 X、不真正关注；
  - 等够时间后自动点确认，能到达邮箱/验证码/内容页；
  - 没有多开 X 关注页、没有点转发/点赞/发帖；
  - 未出现验证码/OTP 被绕过；
  - 若有自动测试/其他模板，至少确认没有破坏原有流程。
- 给用户的交付说明要包含：改了什么、怎么构建、怎么 reload、测试了哪些场景、不支持什么。不要声称“支持所有网站”。

---

## 5. 常见故障排查

| 现象 | 处理 |
|---|---|
| 打开页面没有悬浮按钮 | 确认扩展已启用；刷新页面（安装前打开的页面必须刷新）；确认地址是 `http(s)` 页面而不是 `chrome://` / 本地 `file://`；确认 Chrome/Edge ≥111 |
| “加载已解压的扩展程序”报错 | 选错文件夹：必须直接选包含 `manifest.json` 的那一层；下载 ZIP 必须先解压 |
| 扩展卡片出现红色“错误”/扩展不见了 | 不要把“加载已解压”的源目录移走/删除；重新运行安装脚本，或重新选择 `%LOCALAPPDATA%\XGateSkipper\extension` / `~/Library/Application Support/XGateSkipper/extension` 后重新加载 |
| 出现按钮但点后“超时未通过” | 打开 Console 看 `analyze()`、`lastResult`、`lastSteps`，按第 4 节定位是输入/链接/验证按钮/关注入口/确认按钮/等待时间哪一步不匹配；若站点是真服务端校验，按不支持处理 |
| 提示“太快了” | 页面最少等待时间比 5.6s 长：调大 `CFG.followFirstTryMs` 或增加 `followMaxConfirmTries` |
| macOS 双击 `.command` 没反应/被拦截 | 右键 → 打开；或终端 `chmod +x Install-Mac.command` 后运行；Gatekeeper 提示未验证开发者属正常（未签名脚本） |
| 安装助手没找到浏览器 | 让用户安装桌面版 Chrome 或 Edge（111+）；脚本只支持 Chromium 系 |
| 代理网络连不上 GitHub | 让用户使用自己的代理/镜像下载 ZIP 后解压；安装脚本本身不需要联网 |

---

## 6. 调试/验证命令速查

```js
// 门禁页面 DevTools Console
__SWGATE_BYPASS__.analyze()
__SWGATE_BYPASS__.run()
__SWGATE_BYPASS__.lastResult
__SWGATE_BYPASS__.lastSteps
__SWGATE_BYPASS__.unlocked()
__SWGATE_BYPASS__.emailStepVisible()
```

```bash
# 仓库根目录
node --check content.js
node build-bookmarklet.js
```

---

## 7. 如果要继续做 GitHub 发布/推广

- README 是多语言结构：`.github/readme.md`（English 默认） + `.github/readme-zh_cn.md`（简体中文），顶部 `English | [简体中文](readme-zh_cn.md)` 是语言切换栏。
- 仓库地址：`https://github.com/yudrizzle/x-gate-skipper`
- 当前版本：`2.1.1`；许可证 MIT。
- 修改后如需发布：`git add -A && git commit`、`git push origin main`；不要提交用户账号、站点登录 cookie 或任何第三方站点私有数据。
