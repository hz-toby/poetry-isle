# -*- coding: utf-8 -*-
<#
诗屿一键打包：
  .\build.ps1              # 审计、构建、替换 ShiYu.exe、启动、跑 smoke_test.py
  .\build.ps1 -NoRestart   # 只构建到 dist，不替换正在用的 exe
  .\build.ps1 -Port 8391   # 用另一个端口启动并验收
#>
[CmdletBinding()]
param(
    [int]$Port = 8390,
    [switch]$NoRestart
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location -LiteralPath $Root

function Step($text) { Write-Host ""; Write-Host "== $text ==" -ForegroundColor Cyan }
function Fail($text) { throw $text }

# Python 与 Node：优先用 SHIYU_PYTHON / SHIYU_NODE，再找常见的 3.11 安装位置，最后退回 PATH。
$pythonCandidates = @()
if ($env:SHIYU_PYTHON) { $pythonCandidates += $env:SHIYU_PYTHON }
if ($env:LOCALAPPDATA) { $pythonCandidates += (Join-Path $env:LOCALAPPDATA 'Programs\Python\Python311\python.exe') }
$cmd311 = Get-Command python3.11 -ErrorAction SilentlyContinue
if ($cmd311) { $pythonCandidates += $cmd311.Source }
$cmdPython = Get-Command python -ErrorAction SilentlyContinue
if ($cmdPython) { $pythonCandidates += $cmdPython.Source }
$Python = $null
foreach ($candidate in $pythonCandidates) {
    if ($candidate -and (Test-Path -LiteralPath $candidate)) { $Python = $candidate; break }
}
if (-not $Python) { Fail "找不到 Python，请先安装 Python 3.11，激活 .venv，或设置 SHIYU_PYTHON。" }

$Node = $env:SHIYU_NODE
if (-not $Node -or -not (Test-Path -LiteralPath $Node)) {
    $cmd = Get-Command node -ErrorAction SilentlyContinue
    if (-not $cmd) { Fail "找不到 Node，请安装 Node.js 18+，或设置 SHIYU_NODE。" }
    $Node = $cmd.Source
}

Step "0/5 检查构建前提"
& $Python -c "import sys, PyInstaller; print('Python', sys.version.split()[0], '/ PyInstaller', PyInstaller.__version__)"
if ($LASTEXITCODE -ne 0) { Fail "Python 或 PyInstaller 不可用。" }
if (-not (Test-Path -LiteralPath "ShiYu.spec")) { Fail "缺少 ShiYu.spec。" }
foreach ($required in @("server_favorites.py", "version.py", "smoke_test.py", "seal_audit.py", "author_years.py", "quote_check.py")) {
    if (-not (Test-Path -LiteralPath $required)) { Fail "缺少 $required。" }
}
$appModules = @(
    "static\js\app-core.js", "static\js\app-library.js", "static\js\app-home.js",
    "static\js\app-almanac.js", "static\js\app-atlas.js", "static\js\app-reader.js",
    "static\js\app-search.js", "static\js\app-route.js", "static\js\app-desk.js",
    "static\js\app-boot.js"
)
foreach ($module in $appModules) {
    if (-not (Test-Path -LiteralPath $module)) { Fail "缺少 $module。" }
}
$woff2 = @(Get-ChildItem -LiteralPath "static\fonts\mashanzheng" -Filter "*.woff2" -File -ErrorAction SilentlyContinue)
if ($woff2.Count -ne 92) { Fail "static\fonts\mashanzheng 下有 $($woff2.Count) 个 woff2，期望 92 个。" }
if (-not (Test-Path -LiteralPath "static\fonts\MaShanZheng-OFL.txt")) { Fail "缺少字体 OFL 许可文件。" }
if (-not (Test-Path -LiteralPath $Node)) { Fail "找不到 Node，诗人印算法验收需要 Node。" }
foreach ($module in $appModules) {
    & $Node --check $module
    if ($LASTEXITCODE -ne 0) { Fail "$module 语法检查未通过。" }
}
Write-Host "Node 语法检查通过：10 个前端模块"

Step "1/5 数据审计"
& $Python "seal_audit.py" --check --quiet
if ($LASTEXITCODE -ne 0) { Fail "朱印审计未通过；先修正 seal_audit.csv / seal_review.csv 里的问题，再打包。" }
Write-Host "朱印审计通过，复核表：seal_review.csv"
& $Python "author_years.py" --check --quiet
if ($LASTEXITCODE -ne 0) { Fail "生卒年数据未通过校验；先运行 python author_years.py 重新生成，再打包。" }
Write-Host "生卒年数据校验通过，审核表：author_years.csv"
& $Python "quote_check.py" --check --quiet
if ($LASTEXITCODE -ne 0) { Fail "名句映射未通过；先修正 quotes.json / quote_map.json，再打包。" }
Write-Host "名句 id 映射校验通过，映射表：data/quote_map.json"

Step "2/5 PyInstaller 构建"
& $Python -m PyInstaller --noconfirm --clean "ShiYu.spec"
if ($LASTEXITCODE -ne 0) { Fail "PyInstaller 构建失败。" }

$DistExe = Join-Path $Root "dist\ShiYu.exe"
$TargetExe = Join-Path $Root "ShiYu.exe"
if (-not (Test-Path -LiteralPath $DistExe)) { Fail "没有生成 dist\ShiYu.exe。" }
if ((Get-Item -LiteralPath $DistExe).Length -lt 10000000) { Fail "dist\ShiYu.exe 体积异常。" }
Write-Host ("构建产物：{0:N0} 字节" -f (Get-Item -LiteralPath $DistExe).Length)

if ($NoRestart) {
    Step "2/5 已按 -NoRestart 停在构建产物"
    Write-Host "dist\ShiYu.exe 已更新；没有替换根目录的 ShiYu.exe，也没有重启。"
    exit 0
}

Step "3/5 替换根目录 ShiYu.exe"
Get-Process -Name "ShiYu" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
# 8390 也可能被之前用 python server.py 起的旧服务占着；只清本应用的目标端口。
$oldListen = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
foreach ($conn in @($oldListen)) {
    if (-not $conn) { continue }
    $owner = Get-CimInstance Win32_Process -Filter "ProcessId=$($conn.OwningProcess)" -ErrorAction SilentlyContinue
    if ($owner -and ($owner.ExecutablePath -eq $TargetExe -or $owner.CommandLine -match 'server\.py')) {
        Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
        Write-Host "停止占用 $Port 的旧服务：$($conn.OwningProcess)"
    }
}
Start-Sleep -Seconds 2
if (Test-Path -LiteralPath $TargetExe) {
    $backup = Join-Path $Root ("ShiYu.exe.bak-" + (Get-Date -Format "yyyyMMdd-HHmmss"))
    Copy-Item -LiteralPath $TargetExe -Destination $backup -Force
    Write-Host "旧 exe 备份：$backup"
}
Copy-Item -LiteralPath $DistExe -Destination $TargetExe -Force
Write-Host ("已替换：{0}" -f $TargetExe)

Step "4/5 启动并等待 8390"
$oldPort = $env:SHIYU_PORT
$env:SHIYU_PORT = "$Port"
try {
    Start-Process -FilePath $TargetExe -WorkingDirectory $Root | Out-Null
} finally {
    if ($null -eq $oldPort) {
        Remove-Item Env:\SHIYU_PORT -ErrorAction SilentlyContinue
    } else {
        $env:SHIYU_PORT = $oldPort
    }
}

$ready = $false
for ($i = 0; $i -lt 80; $i++) {
    try {
        $resp = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/" -UseBasicParsing -TimeoutSec 1
        if ($resp.StatusCode -eq 200) { $ready = $true; break }
    } catch { }
    Start-Sleep -Milliseconds 500
}
if (-not $ready) { Fail "ShiYu.exe 已启动，但 http://127.0.0.1:$Port/ 在 40 秒内没有响应。" }
Write-Host "服务已就绪：http://127.0.0.1:$Port/"

Step "5/5 smoke_test.py 验收"
& $Python "smoke_test.py" --port $Port --wait 20
if ($LASTEXITCODE -ne 0) { Fail "smoke_test.py 未通过；应用仍在运行，可查看上面的失败项。" }

Write-Host ""
Write-Host "打包与验收完成。" -ForegroundColor Green

