@echo off
chcp 65001 >nul
title Tao Shortcut Fintrack ra Desktop

set "APP_DIR=%~dp0dist\Fintrack-win32-x64"
set "EXE_PATH=%APP_DIR%\Fintrack.exe"

if not exist "%EXE_PATH%" (
    echo [LOI] Khong tim thay file: "%EXE_PATH%"
    echo Vui long chay lenh "npm run build:exe" truoc.
    pause
    exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$desktop = [Environment]::GetFolderPath('Desktop');" ^
    "$shortcutPath = Join-Path $desktop 'Fintrack.lnk';" ^
    "$ws = New-Object -ComObject WScript.Shell;" ^
    "$sc = $ws.CreateShortcut($shortcutPath);" ^
    "$sc.TargetPath = '%EXE_PATH%';" ^
    "$sc.WorkingDirectory = '%APP_DIR%';" ^
    "$sc.Description = 'Fintrack - Quan Ly Tai Chinh Ca Nhan';" ^
    "$sc.Save();" ^
    "Write-Host ('[THANH CONG] Da tao shortcut Fintrack tai: ' + $shortcutPath)"

echo.
echo Ban co the mo ung dung Fintrack ngay tu man hinh Desktop!
pause
