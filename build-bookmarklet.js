// 由 content.js 生成 bookmarklet 版本：node build-bookmarklet.js
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const core = fs.readFileSync(path.join(dir, 'content.js'), 'utf8');
const code = core + '\n;setTimeout(function(){ if (window.__SWGATE_BYPASS__) window.__SWGATE_BYPASS__.run(); }, 80);';
const jsUrl = 'javascript:' + encodeURIComponent(code);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>社交门禁一键绕过 · 书签安装</title>
<style>
  body{font:15px/1.7 system-ui,"Microsoft YaHei",sans-serif;max-width:820px;margin:40px auto;padding:0 18px;color:#1f2937;background:#f8fafc}
  h1{font-size:24px;margin:0 0 8px} h2{font-size:17px;margin-top:28px}
  .bm{display:inline-block;margin:18px 0;padding:12px 22px;border-radius:999px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;text-decoration:none;font-weight:700;box-shadow:0 6px 18px rgba(99,102,241,.35)}
  code{background:#eef2ff;padding:2px 6px;border-radius:6px}
  ol li{margin:6px 0} .note{color:#64748b;font-size:13px}
</style>
</head>
<body>
<h1>⚡ 社交门禁一键绕过 v2.1.1</h1>
<p>把下面这个按钮 <strong>用鼠标拖到 Chrome 书签栏</strong>（或“更多书签”文件夹）。以后遇到这类“粘贴 X 帖子链接 / 关注博主才能继续”的页面，点一下这个书签就会自动跳过这两步，不需要你真的关注或转发。</p>
<p><a class="bm" id="bm" href="${esc(jsUrl)}" onclick="event.preventDefault(); document.getElementById('tip').style.display='block';">⚡ 绕过验证</a></p>
<p id="tip" style="display:none;color:#b45309">请把这个按钮拖到书签栏，而不是直接点击本页里的它（部分浏览器不允许在本地文件页面运行 javascript: 书签）。</p>
<h2>使用步骤</h2>
<ol>
  <li>把上面的按钮拖到 Chrome 书签栏（没有书签栏就按 Ctrl+Shift+B 显示）。</li>
  <li>打开需要解锁的门禁页面，等页面加载完。</li>
  <li>点一下书签栏里的“⚡ 绕过验证”，等约 10 秒，页面会自动填入它要求的帖子链接、触发关注点击（不打开 X）、等待后点“我已关注/允许准入”。</li>
</ol>
<h2>说明</h2>
<ul>
  <li>通用状态机，不依赖固定 ID：直接观察当前页面可见的链接输入框、帖子链接、“验证/核验/继续”按钮、“去关注”入口和“我已关注/允许准入”按钮，边执行边等下一步出现。</li>
  <li>已实测 3 类不同的前端门禁模板：指定帖子 ID、任意帖子/主页链接、固定 ID 核验模板；不点名具体站点。</li>
  <li>到邮箱、验证码、下一步就停手，不碰邮箱验证；不会真的关注、转发、点赞或发帖。</li>
  <li>如果对方站点真的用 X OAuth / API 查询你的关注关系，纯前端脚本无法伪造，需要单独分析它的协议。</li>
  <li>脚本只在你浏览器里驱动页面自己的按钮和事件，不联网上传任何数据。</li>
</ul>
<p class="note">本页由 build-bookmarklet.js 从 content.js 自动生成 · 同目录还有 Chrome/Edge 扩展版（content.js + manifest.json + icons/）。</p>
</body>
</html>`;
fs.writeFileSync(path.join(dir, 'bookmarklet.html'), html, 'utf8');
fs.writeFileSync(path.join(dir, 'bookmarklet.txt'), jsUrl, 'utf8');
console.log('bookmarklet.html bytes=' + html.length + ' jsUrl length=' + jsUrl.length);
