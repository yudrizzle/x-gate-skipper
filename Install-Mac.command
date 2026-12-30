#!/bin/bash
# X Gate Skipper - macOS installer helper
# Copies the extension to a stable folder, copies that path to the clipboard,
# and opens the extension page of the default Chromium browser (Chrome/Edge).
# Browser security does not allow silent unpacked-extension installation;
# the final 3 clicks stay with the user in the browser.
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
EXT_SRC="$DIR"
DEST="$HOME/Library/Application Support/XGateSkipper/extension"

cleanup() {
  echo
  read -r -p "按回车键退出 / Press Enter to exit " _ || true
}
trap cleanup EXIT

if [ ! -f "$EXT_SRC/manifest.json" ] || [ ! -f "$EXT_SRC/content.js" ] || [ ! -d "$EXT_SRC/icons" ]; then
  echo "❌ 找不到 manifest.json / content.js / icons。"
  echo "❌ Please run this script from the unzipped project root."
  exit 1
fi

# 1) copy extension files to a stable location
mkdir -p "$(dirname "$DEST")"
rm -rf "$DEST"
mkdir -p "$DEST"
cp "$EXT_SRC/manifest.json" "$DEST/"
cp "$EXT_SRC/content.js" "$DEST/"
cp -R "$EXT_SRC/icons" "$DEST/"

# 2) copy path to clipboard
if command -v pbcopy >/dev/null 2>&1; then
  printf '%s' "$DEST" | pbcopy || true
  CLIP_OK=1
else
  CLIP_OK=0
fi

# 3) detect default browser (https handler) via AppleScript ObjC bridge
DEFAULT_APP=""
if command -v osascript >/dev/null 2>&1; then
  DEFAULT_APP="$(osascript -l JavaScript -e 'ObjC.import("AppKit"); ObjC.unwrap($.NSWorkspace.sharedWorkspace.URLForApplicationToOpenURL($.NSURL.URLWithString("https://example.com")).path)' 2>/dev/null || true)"
fi

CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
EDGE="/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"
TARGET=""
URL=""
NAME=""
FALLBACK=0

case "$DEFAULT_APP" in
  *"Google Chrome.app"*)
    if [ -x "$CHROME" ]; then TARGET="$CHROME"; URL="chrome://extensions"; NAME="Google Chrome"; fi
    ;;
  *"Microsoft Edge.app"*)
    if [ -x "$EDGE" ]; then TARGET="$EDGE"; URL="edge://extensions"; NAME="Microsoft Edge"; fi
    ;;
esac

if [ -z "$TARGET" ]; then
  FALLBACK=1
  if [ -x "$CHROME" ]; then
    TARGET="$CHROME"; URL="chrome://extensions"; NAME="Google Chrome"
  elif [ -x "$EDGE" ]; then
    TARGET="$EDGE"; URL="edge://extensions"; NAME="Microsoft Edge"
  fi
fi

echo
echo "=============================================="
echo "  X Gate Skipper 安装助手 (macOS)"
echo "=============================================="
echo
echo "[1/3] 扩展文件已复制到："
echo "      $DEST"
if [ "$CLIP_OK" = "1" ]; then
  echo "      路径已复制到剪贴板。"
else
  echo "      (未能自动复制到剪贴板，请手动复制上面的路径)"
fi
echo

if [ -z "$TARGET" ]; then
  echo "❌ 未找到 Google Chrome 或 Microsoft Edge。"
  echo "   请先安装其中之一（桌面版，111+）。"
  exit 1
fi

if [ "$FALLBACK" = "1" ]; then
  echo "[!] 默认浏览器不是 Chrome/Edge 或无法识别，已改用：$NAME" 
else
  echo "[2/3] 默认浏览器：$NAME"
fi
echo "      打开页面：$URL"
nohup "$TARGET" --new-window "$URL" >/dev/null 2>&1 &

echo
echo "[3/3] 请在打开的浏览器里完成剩余 3 步："
echo "  1) 打开右上角「开发者模式」"
echo "  2) 点击「加载已解压的扩展程序」"
echo "  3) 在文件夹选择框里按 Cmd+Shift+G，粘贴路径并回车，然后点「选择」"
echo
echo "装好后刷新门禁页面，右下角会出现「⚡ 绕过验证」。"
echo "提示：浏览器出于安全限制不允许脚本静默安装扩展，最后这几步必须由你手动确认。"
echo
