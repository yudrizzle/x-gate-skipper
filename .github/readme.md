<div align="center">

English | [简体中文](readme-zh_cn.md)

</div>

<p align="center">
  <img src="../icons/icon128.png" width="128" height="128" alt="X Gate Skipper icon" />
</p>

<h1 align="center">X Gate Skipper</h1>

<p align="center">
  <b>Skip the “paste a tweet link + follow the author” gate on X task-wall pages — straight to the email / next step.</b><br/>
  Chrome / Edge extension · Manifest V3 · client-side DOM automation · zero network requests · no CAPTCHA/OTP bypass
</p>

> **In one sentence:** Open a client-side gate page that requires “paste a tweet link → follow the author → I've followed” to continue. Click “⚡ 绕过验证” (or let it auto-run) and it completes those two steps; it stops at the email / verification code / next step.

---

## What It Is / Is Not

**It is:** a generic browser-side state machine script + Chrome/Edge extension. It watches the currently visible inputs, post links, verify/continue buttons, “go follow” entries and “I've followed / allow access” buttons, and automates the page's own flow.

**It is not:**

- ❌ A reverse proxy, packet-capture/rewrite tool, VPN, or API relay
- ❌ A way to break server-side verification or fake a real X follow relationship
- ❌ A CAPTCHA / SMS / email-OTP bypass tool
- ❌ A bulk-registration, account-warming, engagement-farming, or auto-posting tool

It never actually follows, reposts, likes, or posts; it stops at the email, verification code, or content page.

---

## Features

- **Generic state machine** — No hard-coded template IDs; it advances based on currently visible controls and labels, so changed IDs, copy, or Chinese/English button text still have a good chance of matching.
- **Automatic link detection** — If the page already shows the required post link, it extracts and fills it. If the page only says “any post/profile link from `@handle`”, it reads the handle from `@handle` or the input placeholder and generates a page-compliant link (works only for client-side format checks).
- **Never opens X** — It triggers the page's own follow-click record but blocks navigation; after the page's minimum wait, it automatically clicks “I've followed / Allow access / Enter”.
- **Works with common front-end frameworks** — Native value setter + input/change events; supports `input[type=url]`, textarea, and contenteditable.
- **Dynamic pages** — MutationObserver watches `hidden` / `class` / `style` changes and continues after step transitions.
- **Active-form isolation** — Climbs from the trigger element to the smallest ancestor containing the follow entry, preventing cross-talk between multiple gates/forms on the same page.
- **Open shadow DOM** — Supports open shadow DOM; collects no data, makes no network requests, and uses no remote code.
- **Built-in floating button** — Strong-signal pages run automatically; on weak-signal pages or after a failure, click the bottom-right “⚡ 绕过验证” button to retry.

---

## Ask an AI to install it

Send this to your AI assistant (an agent with local terminal / browser access works best):

> Download and install this GitHub project on my computer: https://github.com/yudrizzle/x-gate-skipper  
> First read `AGENTS.md` and the README in the repo and follow them. Tell me whenever you need me to click or confirm something in the browser. Do not change system policies or force-install anything.

The repo root's [AGENTS.md](../AGENTS.md) is the AI-facing playbook. It covers:

- Download/installation commands for Windows and macOS (including a ZIP fallback when `git` is unavailable)
- The final three clicks that must be done by the user in the browser
- How the gate automation works and what the key functions in `content.js` do
- How to judge whether a new gate page can be supported, and which functions/selectors/labels to adapt
- Which cases must stop and be reported as unsupported

> Chat-only AIs will give you commands and steps to run. Agents with terminal / Computer Use access can clone/download, copy the extension, and open the browser extensions page, but “Developer mode → Load unpacked → select the folder” must still be confirmed by you in the browser (browser security restriction).

## Installation (Chrome / Edge 111+)

### One-click installer helper (Windows / macOS)

Browsers do **not** allow a script to silently install an unpacked extension, so a true “double-click and it is fully installed” flow is impossible. This project ships an installer helper that automates everything it can:

1. Download the repository ZIP and extract it to a normal folder.
2. On Windows, double-click **`Install-Windows.bat`**. On macOS, double-click **`Install-Mac.command`**.
   - On macOS, if Gatekeeper warns about an unidentified developer, right-click the file → Open. If it is not executable, run `chmod +x Install-Mac.command` in Terminal first.
3. The helper automatically:
   - copies the extension to a stable per-user folder (Windows: `%LOCALAPPDATA%\XGateSkipper\extension`; macOS: `~/Library/Application Support/XGateSkipper/extension`);
   - copies that folder path to the clipboard;
   - opens the extension management page of your default browser (Chrome / Edge; falls back to an installed Edge / Chrome if the default is not Chromium-based).
4. You only need three clicks in the browser:
   - enable **Developer mode** in the top-right corner;
   - click **Load unpacked**;
   - paste the path into the folder picker (Windows: `Ctrl+V` in the address bar; macOS: `Cmd+Shift+G`, paste, then select the folder) and confirm.
5. Refresh the gate page — the **⚡ 绕过验证** button will appear in the bottom-right corner.

> The helper requires no admin rights and does not touch the registry or system policies. It only copies extension files, writes the clipboard, and opens the browser's extensions page. A truly silent install would require Chrome Web Store distribution (high review risk) or enterprise browser policies (which put the browser in a “managed” state) — neither is a good fit for this project.

### Manual installation (alternative)

1. Download or clone this repository.
2. Open `chrome://extensions` (Edge: `edge://extensions`) and enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select this folder (the level that contains `manifest.json`).
4. Open any similar gate page. Strong-signal pages run automatically; you can also click the bottom-right **⚡ 绕过验证**.

### Bookmarklet (no extension needed)

1. Open `bookmarklet.html` in your browser.
2. Drag the **⚡ 绕过验证** button from that page to your bookmarks bar (press `Ctrl+Shift+B` to show it first).
3. Click the bookmark on a gate page.

### Console (temporary)

On the gate page, press F12 → Console, paste the full contents of `content.js` and run it, then type `__SWGATE_BYPASS__.run()` and press Enter.

---

## Tested Gate Types (sites not named)

| Type | Link rule | Follow trigger | Result |
|---|---|---|---|
| A. Fixed-post-ID template | Specific status URL (client-side allowlist) | `x.com/intent/follow?...` | Auto-passes both steps and reaches the email step |
| B. Any-post or profile template | Page only mentions `@handle`; accepts any post or profile link | Profile link + “Follow @handle” | Fills link, triggers follow click, waits, then navigates to the content page |
| C. Fixed-ID template | Standalone input + verify button | `x.com/intent/follow` | Verifies link, waits, unlocks the workbench |

> Only “client-side self-attested” gates were tested: the page checks only link format, click records, wait time, and local state.

---

## Scope / Known Limitations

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

## How It Works (simplified)

```text
Observe currently visible controls
  ├─ Find link input + link (already on page, or generate from @handle / placeholder)
  │     → fill with native setter → click "Verify / Check / Continue"
  ├─ Find follow entry (intent/follow link, or x.com/<handle> + follow wording)
  │     → capture-phase preventDefault + temporarily replace window.open
  │     → trigger the page's own click callback (no real follow, no X tab)
  ├─ Wait ≥ 5.6s → click "I've followed / Allow access / Continue / Enter"
  │     → if told it is too fast, retry every 1.6s, up to 14 times
  └─ Email input / OTP input / "Send code" appears → treat as done and stop
```

Code structure (single-file core): `content.js` is an IIFE exposing `window.__SWGATE_BYPASS__`:

```js
__SWGATE_BYPASS__.run()              // run once manually
__SWGATE_BYPASS__.analyze()          // inspect current page detection
__SWGATE_BYPASS__.lastResult         // last result { ok, how, error, steps }
__SWGATE_BYPASS__.lastSteps          // recently executed steps
```

---

## Development / Build

Rebuild the bookmarklet after editing `content.js`:

```bash
node build-bookmarklet.js
```

- Extension manifest: `manifest.json` (MV3, `content_scripts[].world: "MAIN"`, requires Chrome/Edge 111+)
- Icons: `icons/icon16.png`, `icon32.png`, `icon48.png`, `icon128.png`, `icon256.png`, `icon512.png`
- Config constants live in `CFG` at the top of `content.js` (`autoRun`, wait times, retry counts, etc.)
- After editing, remember to click **Reload** on the extension card in `chrome://extensions` / `edge://extensions`

**Pre-release check:**

```bash
node --check content.js
node build-bookmarklet.js
```

---

## Roadmap

- [ ] Externalize site adapters (JSON) so the community can add new templates easily
- [ ] Options page: auto/manual toggle, allow/block lists, dry-run, step logs
- [ ] `all_frames: true` support for gates inside iframes
- [ ] Firefox / Userscript version
- [ ] Chinese/English UI i18n

---

## Privacy

- No analytics, no telemetry, no remote configuration, no `fetch` / XHR network requests
- Does not upload page content or account information
- The only write operation: triggering `localStorage` unlock state on the page it operates on, following that page's own logic

---

## Disclaimer

This tool is only for skipping **client-side forced-follow / task-wall gates** that require “paste a post link / follow the author to continue”, for personal use in reducing forced-interaction interruptions.

- It targets no specific website or creator and does not encourage bypassing paid content, identity verification, or account-security checks.
- If you enjoy a creator's content, please **follow them voluntarily**; good content deserves a follow.
- Some sites' gates may violate platform rules or annoy users, but this tool does not endorse attacking specific sites or abusing them at scale.
- You assume all consequences of using this tool; comply with the target site's terms and your local laws and regulations.

---

## License

[MIT](../LICENSE)
