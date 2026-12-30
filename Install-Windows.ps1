#requires -Version 5.1
<#
    X Gate Skipper - Windows installer helper
    What it does:
      1. Copies the extension into a stable per-user folder
      2. Copies that folder path to the clipboard
      3. Opens the extension management page of your default Chromium browser
         (Chrome / Edge; falls back to whichever is installed)
    Browser security does not allow a script to silently install an unpacked
    extension. The remaining 3 clicks (Developer mode / Load unpacked / select
    the pasted folder) must be done by the user in the browser.
#>
[CmdletBinding()]
param(
    [switch]$NoOpen,
    [string]$DestRoot = (Join-Path $env:LOCALAPPDATA 'XGateSkipper\extension')
)

$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}

function Find-BrowserExe {
    param([string[]]$Candidates)
    foreach ($c in $Candidates) {
        if ($c -and (Test-Path -LiteralPath $c)) { return $c }
    }
    return $null
}

try {
    $src = Split-Path -Parent $MyInvocation.MyCommand.Path
    $manifest = Join-Path $src 'manifest.json'
    $content = Join-Path $src 'content.js'
    $icons = Join-Path $src 'icons'
    if (-not (Test-Path -LiteralPath $manifest) -or -not (Test-Path -LiteralPath $content) -or -not (Test-Path -LiteralPath $icons)) {
        throw "未找到 manifest.json / content.js / icons。请把本脚本放在解压后的项目根目录再运行。"
    }

    # 1) copy extension files to a stable location
    $parent = Split-Path -Parent $DestRoot
    if (-not (Test-Path -LiteralPath $parent)) {
        New-Item -ItemType Directory -Force -Path $parent | Out-Null
    }
    if (Test-Path -LiteralPath $DestRoot) {
        Remove-Item -LiteralPath $DestRoot -Recurse -Force
    }
    New-Item -ItemType Directory -Force -Path $DestRoot | Out-Null
    Copy-Item -LiteralPath $manifest -Destination $DestRoot
    Copy-Item -LiteralPath $content -Destination $DestRoot
    Copy-Item -LiteralPath $icons -Destination $DestRoot -Recurse

    # 2) detect default browser (https association) and installed Chrome/Edge
    $edge = Find-BrowserExe @(
        (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
        (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
        (Join-Path $env:LOCALAPPDATA 'Microsoft\Edge\Application\msedge.exe')
    )
    $chrome = Find-BrowserExe @(
        (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
        (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),
        (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')
    )

    $progId = $null
    try {
        $progId = (Get-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoice' -ErrorAction Stop).ProgId
    } catch {}

    $target = $null
    $url = $null
    $browserName = $null
    if ($progId -match '^(ChromeHTML|Chromium)' -and $chrome) {
        $target = $chrome; $url = 'chrome://extensions'; $browserName = 'Google Chrome'
    } elseif ($progId -match '^(MSEdge|Edge)' -and $edge) {
        $target = $edge; $url = 'edge://extensions'; $browserName = 'Microsoft Edge'
    } elseif ($edge) {
        $target = $edge; $url = 'edge://extensions'; $browserName = 'Microsoft Edge'
    } elseif ($chrome) {
        $target = $chrome; $url = 'chrome://extensions'; $browserName = 'Google Chrome'
    }

    # 3) copy folder path to clipboard
    $clipOk = $false
    try { Set-Clipboard -Value $DestRoot -ErrorAction Stop; $clipOk = $true } catch {
        try { $DestRoot | clip.exe; $clipOk = $true } catch {}
    }

    Write-Host ''
    Write-Host '==============================================' -ForegroundColor Cyan
    Write-Host '  X Gate Skipper 安装助手' -ForegroundColor Cyan
    Write-Host '==============================================' -ForegroundColor Cyan
    Write-Host ''
    Write-Host '[1/3] 扩展文件已复制到：'
    Write-Host "      $DestRoot" -ForegroundColor Green
    if ($clipOk) {
        Write-Host '      路径已复制到剪贴板。' -ForegroundColor Green
    } else {
        Write-Host '      (未能自动复制到剪贴板，请手动复制上面的路径)' -ForegroundColor Yellow
    }
    Write-Host ''
    if (-not $target) {
        Write-Host '[!] 未找到 Google Chrome 或 Microsoft Edge。请先安装其中一个（桌面版，111+）。' -ForegroundColor Yellow
        if (-not $NoOpen) { Read-Host '按回车键退出' | Out-Null }
        exit 1
    }
    Write-Host "[2/3] 默认浏览器 / 已安装浏览器：$browserName"
    Write-Host "      打开页面：$url"
    if ($NoOpen) {
        Write-Host '[NoOpen] 已跳过打开浏览器与交互步骤。' -ForegroundColor DarkGray
        exit 0
    }

    # 4) open default browser / fallback to installed Chromium browser
    Start-Process -FilePath $target -ArgumentList @('--new-window', $url)
    Write-Host ''
    Write-Host '[3/3] 请在打开的浏览器里完成剩余 3 步：'
    Write-Host '  1) 打开右上角「开发者模式」'
    Write-Host '  2) 点击「加载已解压的扩展程序」'
    Write-Host '  3) 在文件夹选择框的地址栏按 Ctrl+V 粘贴路径并回车，然后点「选择文件夹」'
    Write-Host ''
    Write-Host '装好后刷新门禁页面，右下角会出现「⚡ 绕过验证」。' -ForegroundColor Green
    Write-Host '提示：浏览器出于安全限制不允许脚本静默安装扩展，最后这几步必须由你手动确认。' -ForegroundColor DarkGray
    Write-Host ''
    Read-Host '按回车键退出' | Out-Null
} catch {
    Write-Host ''
    Write-Host ('[错误] ' + $_.Exception.Message) -ForegroundColor Red
    Write-Host ''
    if (-not $NoOpen) { Read-Host '按回车键退出' | Out-Null }
    exit 1
}
