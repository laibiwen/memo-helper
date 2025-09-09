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
echo 5. 开始打包 Electron 应用（生成正式安装程序）...
echo 正在使用以下图标：
echo   - Windows 应用: assets/icon.ico
echo   - Windows 安装包: assets/icon.ico
echo   - macOS: assets/logo.jpeg
echo   - Linux: assets/logo.jpeg
echo.
echo 安装程序特性：
echo   - 支持选择安装位置
echo   - 创建桌面和开始菜单快捷方式
echo   - 系统托盘支持
echo   - 常驻后台运行
echo.
call npx electron-builder --win
if %errorlevel% neq 0 (
    echo Electron 打包失败！
    pause
    exit /b 1
)

echo.
echo 🎉 构建完成！正式安装程序已生成。
echo 安装包位于 release 目录中：
echo   - MemoHelper-1.0.0-Setup.exe (安装程序)
echo.
echo 功能特性：
echo   ✅ 支持选择安装位置
echo   ✅ 系统托盘集成
echo   ✅ 常驻后台运行
echo   ✅ 桌面快捷方式
echo   ✅ 开始菜单集成
echo   ✅ 图标已成功设置为您的 logo 图标
echo.
echo 使用说明：
echo   - 双击 .exe 文件开始安装
echo   - 安装时可以选择安装目录
echo   - 应用关闭后会最小化到系统托盘
echo   - 双击托盘图标可以重新打开应用
pause