/* 社交门禁一键绕过 v2.0.0（Chrome 扩展 content script / 书签通用）
 * 用途：在“粘贴指定 X 帖子链接 + 关注博主才能继续”的页面上，自动跳过这两步：
 *   1) 自动从页面里找到它要求的帖子链接，填入输入框并点击“验证/核验/继续”；
 *   2) 找到“去关注 / 前往关注 / intent/follow”入口，触发页面自己的点击记录但不打开 X，
 *      等过页面要求的最短时间后点击“我已关注 / 允许准入 / 继续”；
 *   3) 到邮箱/验证码/下一步就停手（不碰邮箱验证，不真正关注、转发、点赞或发帖）。
 *
 * 设计成“状态机”而不是固定 ID：每一步都重新观察页面当前可见的输入框和按钮，
 * 所以同一套模板改 ID、改文案、改站点域名都能继续用。对页面自身校验（DOM 驱动）有效；
 * 如果对方真的用 X OAuth/API 去查关注关系，纯前端脚本无法伪造。
 */
(() => {
  'use strict';
  if (window.__SWGATE_BYPASS__) return;

  const CFG = {
    autoRun: true,                 // 强特征页面加载后自动执行；想手动可改 false
    autoDelayMs: 1000,
    maxRunMs: 60000,
    followFirstTryMs: 5600,        // 先等 5.6 秒点第一次“我已关注”
    followConfirmGapMs: 1600,      // 若提示太快，隔 1.6 秒再试
    followMaxConfirmTries: 14,
    tickMs: 300,
  };

  const state = {
    running: false,
    autoTried: false,
    autoScheduled: false,
    timer: null,
    toastTimer: null,
    observer: null,
    lastSteps: [],
    lastResult: null,
  };
  window.__SWGATE_BYPASS__ = state;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const txt = (el) => ((el && (el.innerText || el.textContent)) || '').replace(/\s+/g, ' ').trim();

  function isVisible(el) {
    if (!el || !(el instanceof Element) || el.hidden) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 && r.height <= 0) return false;
    const s = getComputedStyle(el);
    return s.display !== 'none' && s.visibility !== 'hidden' && s.visibility !== 'collapse' && s.opacity !== '0';
  }
  function isXDomain() {
    return /^https?:\/\/([^/]+\.)?(x|twitter)\.com(\/|$)/i.test(location.href);
  }
  function labelOf(el) {
    if (!el) return '';
    const bits = [
      txt(el),
      el.value || '',
      el.getAttribute && el.getAttribute('aria-label') || '',
      el.getAttribute && el.getAttribute('title') || '',
      el.getAttribute && el.getAttribute('placeholder') || '',
      el.getAttribute && el.getAttribute('data-placeholder') || '',
      el.id || '',
      el.name || '',
      (typeof el.className === 'string' ? el.className : ''),
    ];
    return bits.join(' ').replace(/\s+/g, ' ').trim();
  }

  /* ---------- 支持 open shadow DOM 的查询 ---------- */
  let rootsCache = { at: 0, roots: null };
  function allRoots() {
    const now = Date.now();
    if (rootsCache.roots && now - rootsCache.at < 800) return rootsCache.roots;
    const roots = [document];
    const visit = (root) => {
      let nodes;
      try { nodes = root.querySelectorAll('*'); } catch (e) { return; }
      for (const n of nodes) {
        if (n.shadowRoot) { roots.push(n.shadowRoot); visit(n.shadowRoot); }
      }
    };
    visit(document);
    rootsCache = { at: now, roots };
    return roots;
  }
  function $all(selector, root) {
    if (root && root !== document) {
      try { return Array.from(root.querySelectorAll(selector)); } catch (e) { return []; }
    }
    const out = [];
    for (const r of allRoots()) {
      try { out.push(...r.querySelectorAll(selector)); } catch (e) {}
    }
    return out;
  }
  function $one(selector, root) { return $all(selector, root)[0] || null; }

  /* ---------- 输入/点击工具 ---------- */
  function setValueOn(el, val) {
    if (!el) return;
    if (el.isContentEditable) {
      try { el.focus({ preventScroll: true }); } catch (e) {}
      el.textContent = val;
      try { el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: val })); } catch (e) {}
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(el, val); else el.value = val;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    try { el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: val })); } catch (e) {}
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function fireClick(el) {
    if (!el) return false;
    try { el.scrollIntoView({ block: 'center', inline: 'center' }); } catch (e) {}
    try { el.focus({ preventScroll: true }); } catch (e) {}
    try { el.click(); return true; } catch (e) {
      try {
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        return true;
      } catch (e2) { return false; }
    }
  }
  function isClickableEl(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    if (tag === 'button' || tag === 'a' || tag === 'input') return true;
    return (el.getAttribute && el.getAttribute('role')) === 'button';
  }
  function visibleClickables(scope) {
    return $all('button, [role="button"], a, input[type="submit"], input[type="button"]', scope).filter(isVisible);
  }

  /* ---------- 识别“含下一步”的最小容器，避免同页其它门禁/表单串台 ---------- */
  function findGateScope(el) {
    if (!el) return document;
    let node = el.parentElement || null;
    for (let d = 0; node && d < 9; d++) {
      if (node === document || node === document.documentElement || node === document.body) break;
      let followSignal = null;
      let clickables = 0;
      try {
        followSignal = node.querySelector('a[href*="intent/follow"], a[href*="intent/user"], #gate-follow-link, #followTaskBtn, [id*="follow" i]');
      } catch (e) {}
      try {
        clickables = node.querySelectorAll('button, a, [role="button"], input[type="submit"], input[type="button"]').length;
      } catch (e) {}
      if (followSignal && clickables >= 2) return node;
      node = node.parentElement;
    }
    try {
      return el.closest('form, section, article, [role="dialog"], [class*="card"], [class*="modal"], [id*="gate"], [class*="gate"]') || document;
    } catch (e) { return document; }
  }

  /* ---------- 帖子链接识别 ---------- */
  function canonicalFromHref(href) {
    let s = String(href || '').trim();
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
    const m = s.match(/https?:\/\/(?:[\w-]+\.)*(?:x|twitter|fxtwitter|vxtwitter|fixupx)\.com\/([A-Za-z0-9_]{1,30})\/status(?:es)?\/(\d{6,25})/i);
    if (!m) return '';
    return 'https://x.com/' + m[1] + '/status/' + m[2];
  }
  function sameLinkValue(a, b) {
    const ca = canonicalFromHref(a) || String(a || '').trim();
    const cb = canonicalFromHref(b) || String(b || '').trim();
    return ca === cb;
  }

  const LINK_INPUT_META_RE = /(?:x\.com|twitter\.com|status|tweet|帖子链接|推文链接|贴文链接|分享链接|输入链接|粘贴链接|链接地址|link|url)/i;
  const NON_LINK_INPUT_RE = /(?:邮箱|email|e-mail|验证码|otp|密码|password|搜索|search|用户名|username|手机|phone)/i;
  const BAD_INPUT_TYPES = /^(hidden|checkbox|radio|submit|button|file|email|password|number|tel|search|image|range|color|date|datetime-local|month|week|time)$/i;

  function pickLinkInput(scope) {
    const root = scope || document;
    const cands = $all('input, textarea, [contenteditable="true"]', root).filter(isVisible);
    let best = null;
    let bestScore = -999;
    for (const el of cands) {
      if ((el.tagName || '').toLowerCase() === 'input') {
        const type = (el.getAttribute('type') || 'text').toLowerCase();
        if (BAD_INPUT_TYPES.test(type)) continue;
      }
      const meta = labelOf(el);
      let s = 0;
      if (el.id === 'gate-link-input' || el.id === 'taskLink' || el.id === 'wlTaskLink' || el.id === 'linkInput') s += 10;
      if (LINK_INPUT_META_RE.test(meta)) s += 5;
      if (NON_LINK_INPUT_RE.test(meta)) s -= 8;
      if (el.isContentEditable || (el.tagName || '').toLowerCase() === 'textarea') s += 1;
      if (s > bestScore) { bestScore = s; best = el; }
    }
    return bestScore > 0 ? best : null;
  }

  function looksLikeXHandle(h) {
    return !!h && /^[A-Za-z0-9_]{2,15}$/.test(h) &&
      !/^(intent|share|home|explore|compose|search|settings|login|logout|signup|signin|messages|notifications|hashtag|tos|privacy)$/i.test(h);
  }
  function findRequiredHandle(root, input) {
    const scope = root || document;
    const bits = [];
    if (scope === document) bits.push((document.body && (document.body.innerText || '')) || '');
    else bits.push((scope.innerText || scope.textContent || ''));
    if (input) bits.push(labelOf(input));
    try { for (const el of $all('input, textarea', scope)) bits.push(labelOf(el)); } catch (e) {}
    const text = bits.join('\n');
    // 优先 x.com/<handle>/status/<id>
    let m = text.match(/(?:https?:\/\/)?(?:[\w-]+\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{2,15})\/status(?:es)?\/(\d{6,25})/i);
    if (m && looksLikeXHandle(m[1])) return { handle: m[1], statusId: m[2] };
    // 再找 x.com/<handle>（排除 intent 等保留路径）
    let mm = text.match(/(?:https?:\/\/)?(?:[\w-]+\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{2,15})(?:[\/?#\s"'<>）)]|$)/i);
    if (mm && looksLikeXHandle(mm[1])) return { handle: mm[1], statusId: '' };
    // 最后找 @handle 提及，优先附近有关注/博主/帖子文案的
    let best = '', bestScore = -1;
    const re = /@([A-Za-z0-9_]{2,15})/g;
    let m3;
    while ((m3 = re.exec(text))) {
      if (!looksLikeXHandle(m3[1])) continue;
      const ctx = text.slice(Math.max(0, m3.index - 80), m3.index + m3[0].length + 80);
      let s = 0;
      if (/关注|博主|站长|作者|指定|推文|帖子|follow/i.test(ctx)) s += 2;
      if (s > bestScore) { bestScore = s; best = m3[1]; }
    }
    return best ? { handle: best, statusId: '' } : null;
  }
  function snowflakeId() {
    // 页面只做格式/正则校验时，给一个形如真实推文 snowflake 的 19 位 ID
    try {
      const ms = BigInt(Date.now());
      return ((ms - 1288834974657n) << 22n).toString();
    } catch (e) {
      return String(Date.now()) + '000000000';
    }
  }

  function pickTaskLink(input, scope) {
    const root = scope || document;
    // 1) 明显被标记成“指定帖子”的元素
    for (const el of $all('#gate-post-link, #gate-post-link a, [data-post-url], a[data-task-link]', root)) {
      const u = canonicalFromHref(el.href || el.getAttribute('data-href') || el.getAttribute('href') || '');
      if (u) return u;
    }
    // 2) 页面里的 X 帖子链接：按可见性、周围文案、是否与输入框同表单打分
    const anchors = $all('a[href]', root);
    let best = '';
    let bestScore = -999;
    for (const a of anchors) {
      const rawHref = a.getAttribute('href') || '';
      if (/\/(?:photo|video|analytics|quotes|retweets|likes|conversation|header_photo)(?:\/|\?|$)/i.test(rawHref)) continue;
      const u = canonicalFromHref(a.href || rawHref);
      if (!u) continue;
      let s = 0;
      if (isVisible(a)) s += 4;
      let nearText = '';
      try {
        const p = a.closest('p, .task-sub, .step, .hint, li, .notice, section, div');
        nearText = p ? txt(p).slice(0, 260) : '';
      } catch (e) {}
      const lab = labelOf(a) + ' ' + nearText;
      if (/打开帖子|指定帖子|任务帖子|目标帖子|原帖|帖子链接|复制链接|打开链接|分享链接|本贴|这条帖子|task\s*post|required\s*post|target\s*post/i.test(lab)) s += 5;
      if (/打开|open|复制|copy|分享|share/i.test(lab)) s += 1;
      if (a.id && /post|task|target|tweet|link/i.test(a.id)) s += 3;
      if (input) {
        const form = input.closest('form, section, article, .card, [class*="gate"], [class*="modal"]');
        if (form && form.contains(a)) s += 3;
      }
      if (s > bestScore) { bestScore = s; best = u; }
    }
    if (best) return best;
    // 3) 输入框里已经填了合法链接
    if (input) {
      const cur = String(input.value || input.innerText || '').trim();
      const u = canonicalFromHref(cur);
      if (u) return u;
    }
    // 4) 页面文本里裸写的链接
    const candidateRoot = root === document ? document.body : root;
    const text = (candidateRoot && (candidateRoot.innerText || candidateRoot.textContent)) || '';
    const m = text.match(/(?:https?:\/\/)?(?:[\w-]+\.)*(?:x|twitter|fxtwitter|vxtwitter)\.com\/[A-Za-z0-9_]{1,30}\/status(?:es)?\/\d{6,25}/i);
    if (m) {
      const u = canonicalFromHref(m[0]);
      if (u) return u;
    }
    // 5) 页面没给具体帖子链接，只写了“任意一条 @handle 的帖子/主页链接”
    const h = findRequiredHandle(root, input);
    if (h) {
      const scopeText = ((root === document ? document.body : root) &&
        (((root === document ? document.body : root).innerText || ''))) || '';
      const meta = (input ? labelOf(input) : '') + ' ' + scopeText;
      const profileAllowed = /(主页链接|主页也行|主页也可以|主页也可|profile\s+link|homepage)/i.test(meta);
      const wantsAny = /(任意一条|任意帖子|任意推文|任一条|随便一条|任何一条|any\s+(?:post|tweet))/i.test(meta);
      if (profileAllowed) return 'https://x.com/' + h.handle;
      if (h.statusId) return 'https://x.com/' + h.handle + '/status/' + h.statusId;
      if (wantsAny || /\/status\//i.test(meta)) return 'https://x.com/' + h.handle + '/status/' + snowflakeId();
      return 'https://x.com/' + h.handle;
    }
    return '';
  }

  /* ---------- 按钮/链接识别 ---------- */
  const VERIFY_RE = /(验证并继续|验证并下一步|验证并进入|核验并继续|核验并下一步|提交链接|提交并继续|立即验证|开始验证|验证链接|核验链接|验证一下|核验|验证|继续|下一步|解锁|\bcontinue\b|\bverify\b|\bnext\b|\bunlock\b|\bproceed\b|\bsubmit\b|\bconfirm\b|\bcheck\b|\benter\b|get\s+access)/i;
  const VERIFY_EXCLUDE_RE = /(验证码|发送验证|重新发送|重新填写|关注|已关注|打开帖子|分享|取消|返回|跳过|登录|注册|提交验证码|提交并注册|绑定|支付|付款|paste|copied|clipboard|剪贴板)/i;

  function pickVerifyBtn(input, scope) {
    const root = scope || document;
    const explicit = $all('#gate-verify-link-btn, #taskBtn, #wlLinkBtn, #continueBtn, [id*="verify" i][id*="link" i]', root).find(isVisible);
    if (explicit) return explicit;
    const all = visibleClickables(root);
    const matches = all.filter((el) => {
      const t = (txt(el) || el.value || '').trim();
      if (!VERIFY_RE.test(t)) return false;
      if (VERIFY_EXCLUDE_RE.test(t)) return false;
      return true;
    });
    if (!matches.length) return null;
    if (input) {
      let box = input.parentElement;
      for (let d = 0; d < 5 && box; d++, box = box.parentElement) {
        const near = matches.find((el) => box.contains(el));
        if (near) return near;
      }
    }
    return matches[0];
  }

  const FOLLOW_TRIGGER_RE = /(前往关注|去关注|立即关注|点击关注|一键关注|关注\s*@[A-Za-z0-9_]+|关注博主|关注作者|关注站长|关注\s*TA|去\s*X\s*关注|去推特关注|打开\s*X\s*关注|前往\s*X|\bfollow\s+(?:us\s+|me\s+)?(?:on\s+x|@[A-Za-z0-9_]+)|\bfollow\s+(?:the\s+)?(?:author|creator|owner)\b|\bgo\s+follow\b|\bfollow\s+now\b|\bclick\s+to\s+follow\b|\bvisit\s+x\s+to\s+follow\b)/i;
  const FOLLOW_CONFIRM_RE = /(我已关注|已关注|完成关注|确认关注|关注完成|允许准入|完成验证|验证通过|下一步|继续|进入|开始使用|解锁|继续访问|i(?:'ve| have)?\s+followed|already\s+followed|^\s*followed\s*$|\benter\s+now\b|^\s*enter\s*$|\bcontinue\b|\bproceed\b|\bunlock\b|\baccess\b|\bstart\b)/i;

  function pickFollowTrigger(scope) {
    const root = scope || document;
    const explicit = $all('#gate-follow-link, #followTaskBtn, #followBtn', root).find(isVisible);
    if (explicit) return explicit;
    const anchors = $all('a[href]', root).filter(isVisible);
    const a1 = anchors.find((a) => /(?:x|twitter)\.com\/intent\/(?:follow|user)/i.test(a.href || ''));
    if (a1) return a1;
    const a2 = anchors.find((a) => /^(?:https?:\/\/)?(?:[\w-]+\.)?(?:x|twitter)\.com\/[A-Za-z0-9_]+\/?$/i.test(a.href || '') && /关注|follow/i.test(labelOf(a)));
    if (a2) return a2;
    return visibleClickables(root).find((el) => {
      const t = (txt(el) || el.value || '').trim();
      if (/(我已关注|已关注|完成关注|确认关注|允许准入)/.test(t)) return false;
      return FOLLOW_TRIGGER_RE.test(t);
    }) || null;
  }

  function pickFollowConfirmBtn(scope) {
    const root = scope || document;
    const explicit = $all('#gate-complete-btn, #followDoneBtn, #enterBtn', root).find(isVisible);
    if (explicit) return explicit;
    return visibleClickables(root).find((el) => {
      const t = (txt(el) || el.value || '').trim();
      if (!FOLLOW_CONFIRM_RE.test(t)) return false;
      if (/(验证码|发送验证|重新发送|重新填写|提交验证码|绑定|支付|付款)/.test(t)) return false;
      if (FOLLOW_TRIGGER_RE.test(t) && !/(我已关注|已关注)/.test(t)) return false;
      return true;
    }) || null;
  }

  function emailStepVisible(scope) {
    const root = scope || document;
    const inputs = $all('input, textarea', root).filter(isVisible);
    if (inputs.some((el) => (el.getAttribute('type') || '').toLowerCase() === 'email' || /(?:邮箱|email|e-mail)/i.test(labelOf(el)))) return true;
    if (inputs.some((el) => /(?:验证码|otp|one-time)/i.test(labelOf(el)))) return true;
    if (visibleClickables(root).some((el) => /(?:发送验证码|获取验证码|发送邮箱验证码|重新发送验证码)/.test(txt(el) || ''))) return true;
    return false;
  }

  function templateUnlocked() {
    const uv = document.getElementById('gate-unlocked-view');
    if (uv && !uv.hidden && isVisible(uv)) return true;
    const wb = document.getElementById('workbench');
    if (wb && !wb.classList.contains('locked')) return true;
    return false;
  }

  function isUnlocked() {
    if (templateUnlocked()) return true;
    const body = document.body;
    if (!body) return false;
    const vis = (body.innerText || '').slice(0, 30000);
    if (/(准入通行证已激活|双通道已开放|解锁成功|门禁已通过|已解锁|验证通过|注册并激活成功|access granted|unlocked)/i.test(vis)) {
      if (!pickLinkInput() && !pickFollowTrigger() && !pickFollowConfirmBtn()) return true;
    }
    return false;
  }

  function analyze() {
    if (isXDomain()) return { strong: false, weak: false, reason: 'x-domain' };
    const input = pickLinkInput();
    const scope = input ? findGateScope(input) : document;
    const verify = input ? pickVerifyBtn(input, scope) : null;
    const link = input ? pickTaskLink(input, scope) : '';
    const trigger = pickFollowTrigger();
    const confirm = pickFollowConfirmBtn();
    const bodyText = (document.body && (document.body.innerText || '')) || '';
    const gateWords = /(解锁|门禁|准入|粘贴.{0,12}(?:帖子|推文|贴文|tweet|post).{0,6}链接|填入.{0,8}链接|关注.{0,12}(?:博主|作者|站长|@|解锁|继续|验证)|我已关注|验证并继续|核验并继续|开始验证|允许准入|verify.{0,20}(?:follow|link)|follow.{0,20}unlock|unlock.{0,20}(?:follow|link)|paste.{0,20}(?:tweet|post).{0,10}link)/i.test(bodyText);
    const strong = !!((input && verify && (link || gateWords)) || (trigger && gateWords) || (confirm && trigger && gateWords));
    const weak = !!(gateWords && (input || trigger || confirm));
    return { strong, weak, input: !!input, verify: !!verify, link: !!link, trigger: !!trigger, confirm: !!confirm, gateWords };
  }

  /* ---------- 提示条 / 悬浮按钮 ---------- */
  function toast(msg, kind = 'info', ms = 6000) {
    let box = document.getElementById('swgate-bypass-toast');
    if (!box) {
      box = document.createElement('div');
      box.id = 'swgate-bypass-toast';
      box.style.cssText = 'position:fixed;right:20px;bottom:76px;z-index:2147483647;max-width:390px;padding:10px 14px;border-radius:10px;background:rgba(17,24,39,.94);color:#fff;font:13px/1.55 system-ui,"Microsoft YaHei",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.28);white-space:pre-wrap;';
      document.documentElement.appendChild(box);
    }
    box.textContent = msg;
    box.style.display = 'block';
    box.style.background = kind === 'error' ? 'rgba(153,27,27,.96)' : kind === 'ok' ? 'rgba(6,95,70,.96)' : 'rgba(17,24,39,.94)';
    clearTimeout(state.toastTimer);
    if (ms > 0) state.toastTimer = setTimeout(() => { if (box) box.style.display = 'none'; }, ms);
  }

  function removeFab() {
    const fab = document.getElementById('swgate-bypass-fab');
    if (fab) fab.remove();
  }
  function ensureFab() {
    let fab = document.getElementById('swgate-bypass-fab');
    if (!fab) {
      fab = document.createElement('button');
      fab.id = 'swgate-bypass-fab';
      fab.type = 'button';
      fab.title = '自动跳过本页的“粘贴 X 帖子链接 / 关注博主”门禁，不会真的关注/转发';
      fab.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483647;padding:10px 16px;border:0;border-radius:999px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;font:600 14px/1.2 system-ui,"Microsoft YaHei",sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(99,102,241,.45);';
      fab.addEventListener('click', () => { state.autoTried = true; runBypass('manual'); });
      document.documentElement.appendChild(fab);
    }
    fab.textContent = state.running ? '⏳ 正在绕过…' : '⚡ 绕过验证';
  }
  function syncFab() {
    if (state.running) { ensureFab(); return; }
    if (isXDomain()) { removeFab(); return; }
    if (emailStepVisible() || isUnlocked()) { removeFab(); return; }
    const a = analyze();
    if (!a.strong && !a.weak) { removeFab(); return; }
    ensureFab();
  }

  /* ---------- 触发关注但不打开 X ---------- */
  function simulateFollowClick(el) {
    const guard = (e) => {
      if (e.target === el || (el.contains && el.contains(e.target))) e.preventDefault();
    };
    const origOpen = window.open;
    window.open = function () {
      return { closed: true, focus() {}, close() {}, blur() {}, postMessage() {} };
    };
    document.addEventListener('click', guard, true);
    try { fireClick(el); } catch (e) {}
    finally {
      setTimeout(() => {
        document.removeEventListener('click', guard, true);
        window.open = origOpen;
      }, 1500);
    }
  }

  /* ---------- 通用状态机 ---------- */
  async function runEngine() {
    const t0 = Date.now();
    let scopeRoot = null;
    let followClickedAt = 0;
    let lastConfirmAt = 0;
    let confirmTries = 0;
    let lastVerifyKey = '';
    let lastVerifyAt = 0;
    const steps = [];
    state.lastSteps = steps;
    const push = (s) => {
      if (steps[steps.length - 1] !== s) { steps.push(s); state.lastSteps = steps.slice(-14); }
    };

    while (Date.now() - t0 < CFG.maxRunMs) {
      if (isUnlocked()) { push('unlocked'); return { ok: true, how: 'unlocked', steps }; }
      if (!scopeRoot || !scopeRoot.isConnected) {
        const inp0 = pickLinkInput();
        if (inp0) scopeRoot = findGateScope(inp0);
        else {
          const trg0 = pickFollowTrigger();
          const cnf0 = pickFollowConfirmBtn();
          scopeRoot = trg0 ? findGateScope(trg0) : (cnf0 ? findGateScope(cnf0) : document);
        }
      }
      const scope = scopeRoot || document;

      if (emailStepVisible(scope)) { push('email-step'); return { ok: true, how: 'email-step', steps }; }

      // 1) 帖子链接步骤
      const input = pickLinkInput(scope);
      if (input) {
        const verify = pickVerifyBtn(input, scope);
        const link = pickTaskLink(input, scope);
        if (link) {
          const cur = String(input.value || input.innerText || '').trim();
          if (!sameLinkValue(cur, link)) {
            setValueOn(input, link);
            push('fill-link');
            toast('⚡ 已自动填入页面要求的帖子链接，正在点“验证并继续”…', 'info', 0);
            await sleep(150);
          }
          if (verify) {
            const key = link + '|' + (verify.id || txt(verify));
            if (key !== lastVerifyKey || Date.now() - lastVerifyAt > 2500) {
              fireClick(verify);
              lastVerifyKey = key;
              lastVerifyAt = Date.now();
              push('click-verify');
              await sleep(900);
              continue;
            }
          }
        }
        await sleep(CFG.tickMs);
        continue;
      }

      // 2) 关注步骤
      const trigger = pickFollowTrigger(scope);
      const confirm = pickFollowConfirmBtn(scope);
      if (!followClickedAt && trigger) {
        simulateFollowClick(trigger);
        followClickedAt = Date.now();
        push('click-follow');
        toast('⏳ 已触发关注步骤（不打开 X，不真正关注），等最短时间后点“我已关注”…', 'info', 0);
        await sleep(450);
        continue;
      }
      if (followClickedAt) {
        const elapsed = Date.now() - followClickedAt;
        if (confirm && elapsed >= CFG.followFirstTryMs && Date.now() - lastConfirmAt >= CFG.followConfirmGapMs && confirmTries < CFG.followMaxConfirmTries) {
          fireClick(confirm);
          lastConfirmAt = Date.now();
          confirmTries++;
          push('click-follow-confirm#' + confirmTries);
          await sleep(900);
          continue;
        }
      }
      await sleep(CFG.tickMs);
    }
    throw new Error('超时未通过：该站可能要求真正的 X OAuth/API 校验，或页面结构不在支持范围内');
  }

  async function runBypass(source) {
    if (state.running) return state.lastResult;
    state.running = true;
    state.lastSteps = [];
    syncFab();
    try {
      if (isXDomain()) {
        toast('这是 X 站内页面，不需要绕过', 'error', 3000);
        state.lastResult = { ok: false, error: 'x-domain' };
        return state.lastResult;
      }
      if (isUnlocked() || templateUnlocked()) {
        toast('✅ 本页已经解锁', 'ok', 4000);
        state.lastResult = { ok: true, how: 'already-unlocked' };
        return state.lastResult;
      }
      if (emailStepVisible()) {
        toast('✅ 链接/关注门禁已经通过，当前已在邮箱步骤', 'ok', 4000);
        state.lastResult = { ok: true, how: 'already-email-step' };
        return state.lastResult;
      }
      toast('⚡ 通用门禁绕过开始（' + (source || 'manual') + '）…', 'info', 0);
      const res = await runEngine();
      state.lastResult = res;
      if (res.how === 'email-step') toast('✅ 已跳过“粘贴帖子链接 + 关注博主”两步，现在到邮箱步骤了', 'ok', 7000);
      else toast('✅ 门禁已通过 / 已解锁', 'ok', 7000);
      return res;
    } catch (e) {
      const msg = e && e.message ? e.message : String(e);
      state.lastResult = { ok: false, error: msg, steps: state.lastSteps.slice() };
      toast('❌ ' + msg, 'error', 9000);
      return state.lastResult;
    } finally {
      state.running = false;
      syncFab();
    }
  }

  /* ---------- 自动执行 ---------- */
  function scheduleAuto() {
    if (!CFG.autoRun || state.autoTried || state.running || state.autoScheduled) return;
    const a = analyze();
    if (!a.strong) return;
    state.autoScheduled = true;
    setTimeout(() => {
      state.autoScheduled = false;
      if (state.autoTried || state.running) return;
      const a2 = analyze();
      if (!a2.strong) return;
      state.autoTried = true;
      runBypass('auto');
    }, CFG.autoDelayMs);
  }

  function tick() {
    syncFab();
    scheduleAuto();
  }
  function start() {
    tick();
    try {
      state.observer = new MutationObserver(() => {
        clearTimeout(state.timer);
        state.timer = setTimeout(tick, 350);
      });
      state.observer.observe(document.documentElement, {
        childList: true, subtree: true,
        attributes: true, attributeFilter: ['hidden', 'class', 'style', 'aria-hidden'],
      });
    } catch (e) {}
    // 有些页面用计时器/路由变化推进步骤
    setInterval(tick, 2500);
  }

  state.run = runBypass;
  state.detect = () => analyze();
  state.unlocked = isUnlocked;
  state.emailStepVisible = emailStepVisible;
  state.analyze = analyze;
  state.syncFab = syncFab;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
