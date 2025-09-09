@echo off
echo 开始构建应用...

echo.
echo 1. 清理旧的构建文件...
if exist dist rmdir /s /q dist
if exist release rmdir /s /q release

echo.
echo 2. 检查图标文件...
if not exist assets\icon.ico (
    echo 警告：assets\icon.ico 文件不存在！
    echo 将使用默认图标进行构建。
    pause
)
if not exist assets\logo.jpeg (
    echo 警告：assets\logo.jpeg 文件不存在！
    echo 将使用默认图标进行构建。
    pause
)

echo.
echo 3. 构建 Vue 应用...
call npm run build:vue
if %errorlevel% neq 0 (
    echo Vue 构建失败！
    pause
    exit /b 1
)

echo.
echo 4. 检查构建文件...
if not exist dist\index.html (
    echo 错误：dist\index.html 文件不存在！
    pause
    exit /b 1
)

echo.
echo 5. 开始打包 Electron 应用（使用 assets/icon 图标）...
echo 正在使用以下图标：
echo   - Windows 应用: assets/icon.ico
echo   - Windows 安装包: assets/icon.ico
echo   - macOS: assets/logo.jpeg
echo   - Linux: assets/logo.jpeg
echo.
call npx electron-builder --win
if %errorlevel% neq 0 (
    echo Electron 打包失败！
    pause
    exit /b 1
)

echo.
echo 构建完成！应用包位于 release 目录中。
echo 图标已成功设置为您的 logo 图标。
echo 产品名称：MemoHelper (备忘录助手)
pause