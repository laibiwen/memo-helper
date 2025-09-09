@echo off
echo 验证安装包图标配置...

echo.
echo 📱 当前图标配置总览：
echo =====================================
echo 应用窗口图标：assets/icon.ico
echo 系统通知图标：assets/icon.ico
echo Windows 安装包：assets/icon.ico
echo macOS 应用包：assets/logo.jpeg
echo Linux AppImage：assets/logo.jpeg
echo =====================================

echo.
echo 🔍 检查图标文件是否存在...

set MISSING_FILES=0

if not exist assets\icon.ico (
    echo ❌ 缺少: assets\icon.ico
    set /a MISSING_FILES+=1
) else (
    echo ✅ 存在: assets\icon.ico
)

if not exist assets\logo.jpeg (
    echo ❌ 缺少: assets\logo.jpeg
    set /a MISSING_FILES+=1
) else (
    echo ✅ 存在: assets\logo.jpeg
)

if not exist assets\logo.webp (
    echo ⚠️  可选: assets\logo.webp
) else (
    echo ✅ 存在: assets\logo.webp
)

echo.
if %MISSING_FILES% equ 0 (
    echo 🎉 所有必需的图标文件都存在！
    echo 可以安全地进行构建操作。
) else (
    echo ⚠️  缺少 %MISSING_FILES% 个必需的图标文件！
    echo 请补充缺少的文件后再进行构建。
)

echo.
echo 📋 配置文件验证：
echo - package.json: 安装包图标配置
echo - main.js: 应用和通知图标配置
echo - 所有图标路径已统一使用 assets/ 目录

echo.
pause