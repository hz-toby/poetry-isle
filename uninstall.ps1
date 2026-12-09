# 卸载诗屿：删桌面快捷方式 + 删本目录（含诗词库与收藏）
# 运行后 2 秒自动删除，不用重启。
$ErrorActionPreference = "SilentlyContinue"
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path

Get-Process -Name ShiYu -ErrorAction SilentlyContinue | Stop-Process -Force

$lnk = Join-Path ([Environment]::GetFolderPath("Desktop")) "诗屿.lnk"
if (Test-Path $lnk) { Remove-Item -LiteralPath $lnk -Force }

# 窗口尺寸记忆存在这里，一并清掉
$state = Join-Path $env:LOCALAPPDATA "ShiYu"
if (Test-Path $state) { Remove-Item -LiteralPath $state -Recurse -Force }

Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "timeout /t 2 >nul & rd /s /q `"$dir`"" -WindowStyle Hidden
