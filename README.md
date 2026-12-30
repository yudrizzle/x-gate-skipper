<p align="center">
  <img src="icons/icon128.png" width="128" height="128" alt="X Gate Skipper icon" />
</p>

<h1 align="center">X Gate Skipper · 社交门禁一键绕过</h1>

<p align="center">
  <b>跳过 X 任务墙的「粘贴指定帖子链接 + 关注博主」两步，直达邮箱 / 下一步。</b><br/>
  Chrome / Edge 扩展 · Manifest V3 · 纯本地 DOM 自动化 · 零网络请求 · 不碰验证码<br/>
  <b>Skip the “paste a tweet link + follow the author” gate on X task-wall pages — straight to the email / next step.</b><br/>
  Chrome / Edge extension · Manifest V3 · client-side DOM automation · zero network requests · no CAPTCHA/OTP bypass
</p>

> **一句话 / In one sentence:**  
> 中文：打开“贴帖子链接 → 关注博主 → 我已关注”才能继续的前端门禁页，右下角出现「⚡ 绕过验证」，点一下（或自动）完成这两步；到邮箱/验证码/下一步就停手。  
> English: Open a client-side gate page that requires “paste a tweet link → follow the author → I've followed” to continue. Click “⚡ 绕过验证” (or let it auto-run) and it completes those two steps; it stops at the email/verification code/next step.

---

## 它是什么 / 不是什么 · What It Is / Is Not

### 中文

**是**：一个浏览器端通用状态机脚本 + Chrome/Edge 扩展。它观察页面上当前可见的输入框、帖子链接、验证/继续按钮、“去关注”入口和“我已关注/允许准入”按钮，按页面自己的流程自动操作。

**不是**：

- ❌ 反向代理、抓包改包工具、VPN、API 中转
- ❌ 破解服务端验证、伪造真实 X 关注关系
- ❌ 验证码/短信/邮箱验证码绕过工具
- ❌ 批量注册、养号、刷量或自动发帖工具

它不会真的关注、转发、点赞或发帖；到邮箱、验证码或内容页就停。

### English

**It is:** a generic browser-side state machine script + Chrome/Edge extension. It watches the currently visible inputs, post links, verify/continue buttons, “go follow” entries and “I've followed / allow access” buttons, and automates the page's own flow.

**It is not:**

- ❌ A reverse proxy, packet-capture/rewrite tool, VPN, or API relay
- ❌ A way to break server-side verification or fake a real X follow relationship
- ❌ A CAPTCHA / SMS / email-OTP bypass tool
- ❌ A bulk-registration, account-warming, engagement-farming, or auto-posting tool

It never actually follows, reposts, likes, or posts; it stops at the email, verification code, or content page.

---

## 特性 · Features

- **通用状态机 / Generic state machine**  
  中文：不写死某套模板的 ID，按当前可见控件和文案自动推进；改 ID/改文案/中英文按钮仍有较大机会命中。  
  English: No hard-coded template IDs — it advances based on currently visible controls and labels, so changed IDs, copy, or Chinese/English button text still have a good chance of matching.

- **自动识别链接 / Automatic link detection**  
  中文：页面已有指定帖子链接时，自动提取填入；页面只写“任意一条 `@handle` 帖子/主页链接”时，从 `@handle` 或输入框占位符里提取账号并生成符合页面规则的链接（仅对前端格式校验有效）。  
  English: If the page already shows the required post link, it extracts and fills it. If the page only says “any post/profile link from `@handle`”, it reads the handle from `@handle` or the input placeholder and generates a page-compliant link (works only for client-side format checks).

- **不打开 X / Never opens X**  
  中文：触发页面自己的“去关注”点击记录，但阻止跳转；等过页面最短时间后自动点“我已关注 / 允许准入 / 进入”。  
  English: It triggers the page's own follow-click record but blocks navigation; after the page's minimum wait, it automatically clicks “I've followed / Allow access / Enter”.

- **兼容常见前端框架 / Works with common front-end frameworks**  
  中文：原生 value setter + input/change 事件；支持 `input[type=url]`、textarea、contenteditable。  
  English: Native value setter + input/change events; supports `input[type=url]`, textarea, and contenteditable.

- **动态页面 / Dynamic pages**  
  中文：MutationObserver 监听 hidden/class/style 变化，步骤切换后自动继续。  
  English: MutationObserver watches `hidden`/`class`/`style` changes and continues after step transitions.

- **当前表单隔离 / Active-form isolation**  
  中文：从触发元素向上找“包含 follow 入口的最小容器”，避免同一页面多个门禁/表单串台。  
  English: Climbs from the trigger element to the smallest ancestor containing the follow entry, preventing cross-talk between multiple gates/forms on the same page.

- **open shadow DOM**  
  中文：支持 open shadow DOM；不收集任何数据、不发起任何网络请求、无远程代码。  
  English: Supports open shadow DOM; collects no data, makes no network requests, and uses no remote code.

- **自带悬浮按钮 / Built-in floating button**  
  中文：强特征页面自动执行；弱特征页面或失败后可点右下角「⚡ 绕过验证」重试。  
  English: Strong-signal pages run automatically; on weak-signal pages or after a failure, click the bottom-right “⚡ 绕过验证” button to retry.

---

## 安装（Chrome / Edge 111+）· Installation (Chrome / Edge 111+)

### 中文

1. 下载或克隆本仓库。
2. 打开 `chrome://extensions`（Edge：`edge://extensions`），开启右上角 **开发者模式**。
3. 点击 **加载已解压的扩展程序**，选择本目录（含 `manifest.json` 的那一层）。
4. 打开任意同类门禁页面。强特征页面会自动执行；也可以点右下角「⚡ 绕过验证」。

### English

1. Download or clone this repository.
2. Open `chrome://extensions` (Edge: `edge://extensions`) and enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select this folder (the level that contains `manifest.json`).
4. Open any similar gate page. Strong-signal pages run automatically; you can also click the bottom-right **⚡ 绕过验证**.

### 书签版（免装扩展）· Bookmarklet (no extension needed)

**中文**

1. 用浏览器打开 `bookmarklet.html`。
2. 把页面里的「⚡ 绕过验证」按钮拖到书签栏（先按 `Ctrl+Shift+B` 显示书签栏）。
3. 在门禁页面点一下该书签即可。

**English**

1. Open `bookmarklet.html` in your browser.
2. Drag the **⚡ 绕过验证** button from that page to your bookmarks bar (press `Ctrl+Shift+B` to show it first).
3. Click the bookmark on a gate page.

### 控制台临时执行 · Console (temporary)

**中文**：在门禁页按 F12 → Console，粘贴 `content.js` 全文执行，再输入 `__SWGATE_BYPASS__.run()` 回车。

**English**: On the gate page, press F12 → Console, paste the full contents of `content.js` and run it, then type `__SWGATE_BYPASS__.run()` and press Enter.

---

## 实测过的门禁类型（不点名具体站点）· Tested Gate Types (sites not named)

| 类型 / Type | 链接规则 / Link rule | 关注入口 / Follow trigger | 结果 / Result |
|---|---|---|---|
| A. 指定帖子 ID 模板 / Fixed-post-ID template | 指定帖子状态链接（前端白名单） / Specific status URL (client-side allowlist) | `x.com/intent/follow?...` | 自动通过前两步，到达邮箱步骤 / Auto-passes both steps and reaches the email step |
| B. 任意帖子/主页模板 / Any-post or profile template | 页面只写 `@handle`，接受任意帖子/主页链接 / Page only mentions `@handle`; accepts any post or profile link | 个人主页链接 + “去关注 @handle” / Profile link + “Follow @handle” | 自动填链接、触发关注点击、等待后跳转内容页 / Fills link, triggers follow click, waits, then navigates to the content page |
| C. 固定 ID 模板 / Fixed-ID template | 独立输入框 + 核验按钮 / Standalone input + verify button | `x.com/intent/follow` | 自动核验链接、等待、解锁工作台 / Verifies link, waits, unlocks the workbench |

> 以上仅验证“前端自证”类门禁：页面只检查链接格式/点击记录/等待时间/本地状态。  
> Only “client-side self-attested” gates were tested: the page checks only link format, click records, wait time, and local state.

---

## 适配范围 / 已知限制 · Scope / Known Limitations

### 中文

**通常可以自动尝试：**

- “粘贴链接 → 验证/继续 → 去关注 → 等几秒 → 我已关注/允许准入”的页面
- 中英文按钮：继续 / 验证 / 核验 / Continue / Verify / Follow / Enter / Unlock 等
- 隐藏步骤、动态渲染、跳转新页面、`localStorage` 解锁
- 链接规则：指定帖子、任意帖子、个人主页链接、带文字分享文本

**不支持：**

- 真正使用 X OAuth / X API 校验你是否关注/点赞/转发的站点
- 要求真实发帖/转发/评论并由服务端核验的站点
- 页面不提供具体帖子链接、但服务端会校验帖子是否真实存在且属于指定账号（脚本只能生成格式合法的占位链接）
- 图形验证码、滑块、短信验证码、邮箱验证码
- iframe 内的门禁（当前 `all_frames: false`）
- closed shadow DOM
- Firefox / Safari / 手机端（未移植；`world: "MAIN"` 等需要按浏览器调整）

**注意**：不是“大部分网站通杀”。它是一个覆盖常见“X 任务墙”前端模板的启发式状态机，新站点可能需要补一条适配规则。

### English

**Usually worth trying automatically:**

- Pages following “paste link → verify/continue → go follow → wait a few seconds → I've followed / allow access”
- Chinese/English buttons: 继续 / 验证 / 核验 / Continue / Verify / Follow / Enter / Unlock, etc.
- Hidden steps, dynamic rendering, navigation to a new page, `localStorage` unlocks
- Link rules: specific post, any post, profile link, share text containing a link

**Not supported:**

- Sites that truly use X OAuth / X API to verify whether you followed, liked, or reposted
- Sites requiring a real post/repost/comment and verifying it server-side
- Pages that do not provide a specific post link, but whose server verifies that the post exists and belongs to the required account (the script can only generate a format-valid placeholder link)
- Image CAPTCHAs, sliders, SMS codes, email OTP codes
- Gates inside iframes (currently `all_frames: false`)
- Closed shadow DOM
- Firefox / Safari / mobile (not ported; `world: "MAIN"` and similar details need browser-specific changes)

**Note:** This is not a “universal bypass for most sites.” It is a heuristic state machine covering common X task-wall front-end templates; new sites may require an extra adapter rule.

---

## 工作原理（简化）· How It Works (simplified)

```text
观察当前可见控件 / Observe currently visible controls
  ├─ 找到链接输入框 + 链接（页面已有，或从 @handle/占位符生成）
  │  Find link input + link (already on page, or generate from @handle/placeholder)
  │     → 原生 setter 填值 → 点“验证/核验/继续/Continue”
  │     → fill with native setter → click "Verify / Check / Continue"
  ├─ 找到关注入口（intent/follow 链接，或 x.com/<handle> + 关注文案）
  │  Find follow entry (intent/follow link, or x.com/<handle> + follow wording)
  │     → 捕获阶段 preventDefault + 临时替换 window.open
  │     → capture-phase preventDefault + temporarily replace window.open
  │     → 触发页面自己的 click 回调（不真正关注、不打开 X）
  │     → trigger the page's own click callback (no real follow, no X tab)
  ├─ 等待 ≥ 5.6s → 点“我已关注/允许准入/继续/Enter”
  │  Wait ≥ 5.6s → click "I've followed / Allow access / Continue / Enter"
  │     → 若提示太快，每 1.6s 重试，最多 14 次
  │     → if told it is too fast, retry every 1.6s, up to 14 times
  └─ 出现 email 输入 / OTP 输入 / 发送验证码 → 判定完成并停手
     Email input / OTP input / "Send code" appears → treat as done and stop
```

代码结构（单文件 core）：`content.js` 内为 IIFE，暴露 `window.__SWGATE_BYPASS__`：  
Code structure (single-file core): `content.js` is an IIFE exposing `window.__SWGATE_BYPASS__`:

```js
__SWGATE_BYPASS__.run()              // 手动执行一次 / run once manually
__SWGATE_BYPASS__.analyze()          // 查看当前页面识别结果 / inspect current page detection
__SWGATE_BYPASS__.lastResult         // 最近一次结果 { ok, how, error, steps } / last result
__SWGATE_BYPASS__.lastSteps          // 最近执行过的步骤 / recently executed steps
```

---

## 开发 / 构建 · Development / Build

修改 `content.js` 后重建书签版：  
Rebuild the bookmarklet after editing `content.js`:

```bash
node build-bookmarklet.js
```

- 扩展清单：`manifest.json`（MV3，`content_scripts[].world: "MAIN"`，需要 Chrome/Edge 111+）  
  Extension manifest: `manifest.json` (MV3, `content_scripts[].world: "MAIN"`, requires Chrome/Edge 111+)
- 图标：`icons/icon16.png`、`icon32.png`、`icon48.png`、`icon128.png`、`icon256.png`、`icon512.png`  
  Icons: `icons/icon16.png`, `icon32.png`, `icon48.png`, `icon128.png`, `icon256.png`, `icon512.png`
- 配置常量在 `content.js` 顶部 `CFG`（`autoRun`、等待时间、重试次数等）  
  Config constants live in `CFG` at the top of `content.js` (`autoRun`, wait times, retry counts, etc.)
- 修改后记得在 `chrome://extensions` / `edge://extensions` 点该扩展的“重新加载”  
  After editing, remember to click **Reload** on the extension card in `chrome://extensions` / `edge://extensions`

**发布前自检 · Pre-release check**：

```bash
node --check content.js
node build-bookmarklet.js
```

---

## Roadmap

- [ ] 站点适配规则外置（JSON adapters），方便社区补新模板  
  Externalize site adapters (JSON) so the community can add new templates easily
- [ ] Options 页面：自动/手动开关、黑白名单、dry-run、步骤日志  
  Options page: auto/manual toggle, allow/block lists, dry-run, step logs
- [ ] `all_frames: true` 支持 iframe 门禁  
  `all_frames: true` support for gates inside iframes
- [ ] Firefox / Userscript 版  
  Firefox / Userscript version
- [ ] 中英文界面 i18n  
  Chinese/English UI i18n

---

## 隐私 · Privacy

### 中文

- 无 analytics、无遥测、无远程配置、无任何 `fetch` / XHR 网络请求
- 不上传页面内容或账号信息
- 唯一写操作：在它操作的页面上按页面自身逻辑触发 `localStorage` 解锁状态

### English

- No analytics, no telemetry, no remote configuration, no `fetch` / XHR network requests
- Does not upload page content or account information
- The only write operation: triggering `localStorage` unlock state on the page it operates on, following that page's own logic

---

## 免责声明 · Disclaimer

### 中文

本工具仅用于跳过“必须粘贴帖子链接 / 关注博主才能继续查看”的**前端强制关注/任务墙**，供个人减少强制互动打扰使用。

- 不针对任何具体网站或创作者；不鼓励绕过付费内容、身份认证、账号安全验证。
- 如果你喜欢某个博主的内容，请**自愿关注**支持；好内容值得一个关注。
- 部分站点的门禁可能违反平台规则或让用户反感，但本工具不主张对具体站点进行攻击或批量滥用。
- 使用本工具产生的一切后果由使用者自行承担；请遵守目标网站条款与当地法律法规。

### English

This tool is only for skipping **client-side forced-follow / task-wall gates** that require “paste a post link / follow the author to continue”, for personal use in reducing forced-interaction interruptions.

- It targets no specific website or creator and does not encourage bypassing paid content, identity verification, or account-security checks.
- If you enjoy a creator's content, please **follow them voluntarily**; good content deserves a follow.
- Some sites' gates may violate platform rules or annoy users, but this tool does not endorse attacking specific sites or abusing them at scale.
- You assume all consequences of using this tool; comply with the target site's terms and your local laws and regulations.

---

## License

[MIT](LICENSE)
