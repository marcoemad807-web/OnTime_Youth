@echo off
cd /d "%~dp0"
where node >nul 2>nul
if not errorlevel 1 (
  node server.mjs
) else (
  powershell.exe -NoProfile -Command "$pkg=Get-AppxPackage OpenAI.CodexPrimaryRuntime* | Sort-Object Version -Descending | Select-Object -First 1; if ($pkg) { & (Join-Path $pkg.InstallLocation 'dependencies\node\bin\node.exe') server.mjs } else { Write-Host 'Install Node.js 22 or later' }"
)
pause
