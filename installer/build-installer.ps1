# 诗屿 Windows 安装包构建脚本
# 用法：
#   .\installer\build-installer.ps1             # 先跑 build.ps1 -NoRestart，再打安装包
#   .\installer\build-installer.ps1 -SkipBuild  # 直接用现有 dist\ShiYu.exe 打安装包
[CmdletBinding()]
param(
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest
$Root = Split-Path -Parent $PSScriptRoot
$Iss = Join-Path $Root "installer\ShiYu.iss"
$Exe = Join-Path $Root "dist\ShiYu.exe"
$OutDir = Join-Path $Root "dist\installer"
$OutExe = Join-Path $OutDir "ShiYu-v249-win64-setup.exe"

function Step($text) { Write-Host ""; Write-Host "== $text ==" -ForegroundColor Cyan }

$innoCandidates = @()
if ($env:INNO_SETUP_HOME) { $innoCandidates += (Join-Path $env:INNO_SETUP_HOME "ISCC.exe") }
if ($env:USERPROFILE) { $innoCandidates += (Join-Path $env:USERPROFILE ".tools\InnoSetup7\ISCC.exe") }
$innoCandidates += "C:\Program Files\Inno Setup 7\ISCC.exe"
$innoCandidates += "C:\Program Files (x86)\Inno Setup 7\ISCC.exe"
$innoCandidates += "C:\Program Files\Inno Setup 6\ISCC.exe"
$innoCandidates += "C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
$Iscc = $null
foreach ($candidate in $innoCandidates) {
    if ($candidate -and (Test-Path -LiteralPath $candidate)) { $Iscc = $candidate; break }
}
if (-not $Iscc) {
    throw "找不到 ISCC.exe。先装 Inno Setup 7，或设置 INNO_SETUP_HOME。"
}

if (-not $SkipBuild) {
    Step "1/3 构建 ShiYu.exe"
    & (Join-Path $Root "build.ps1") -NoRestart
    if ($LASTEXITCODE -ne 0) { throw "build.ps1 失败。" }
} else {
    Step "1/3 跳过构建，使用现有 dist\ShiYu.exe"
}

if (-not (Test-Path -LiteralPath $Exe)) { throw "缺少 dist\ShiYu.exe。" }
$item = Get-Item -LiteralPath $Exe
$fileVersion = $item.VersionInfo.FileVersion
Write-Host ("ShiYu.exe：{0:N0} 字节，文件版本 {1}" -f $item.Length, $fileVersion)
if ($fileVersion -ne "2.49.0.0") {
    throw "dist\ShiYu.exe 文件版本是 $fileVersion，期望 2.49.0.0；先重新构建。"
}

Step "2/3 Inno Setup 编译"
New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
& $Iscc $Iss
if ($LASTEXITCODE -ne 0) { throw "ISCC 编译失败。" }
if (-not (Test-Path -LiteralPath $OutExe)) { throw "没有生成 $OutExe。" }

Step "3/3 校验值"
$hash = (Get-FileHash -LiteralPath $OutExe -Algorithm SHA256).Hash
$installer = Get-Item -LiteralPath $OutExe
$shaFile = Join-Path $OutDir "SHA256.txt"
Set-Content -LiteralPath $shaFile -Encoding ASCII -Value ("{0}  {1}" -f $hash, $installer.Name)
Write-Host ("安装包：{0}" -f $OutExe)
Write-Host ("体积：{0:N0} 字节（{1:N2} GB）" -f $installer.Length, ($installer.Length / 1GB))
Write-Host ("SHA256：{0}" -f $hash)
Write-Host ("校验文件：{0}" -f $shaFile)
