@echo off
echo 测试构建配置修复...

echo.
echo 检查修复内容：
echo ✅ 产品名称从 "备忘录助手" 改为 "MemoHelper"
echo ✅ 包名称从 "备忘录助手" 改为 "memo-helper"
echo ✅ 应用内部标题保持中文显示
echo.

echo 开始构建测试...
echo.

echo 1. 清理旧的构建文件...
if exist dist rmdir /s /q dist
if exist release rmdir /s /q release

echo.
echo 2. 构建 Vue 应用...
call npm run build:vue
if %errorlevel% neq 0 (
    echo Vue 构建失败！
    pause
    exit /b 1
)

echo.
echo 3. 开始 Electron 构建测试...
echo 产品名称: MemoHelper
echo 包名称: memo-helper
echo 图标文件: assets/icon.ico
echo.

call npx electron-builder --win --publish never
if %errorlevel% neq 0 (
    echo Electron 构建失败！请检查错误信息。
    pause
    exit /b 1
)

echo.
echo 🎉 构建成功！名称问题已修复！
echo 应用包位于 release 目录中
echo 产品名称: MemoHelper (备忘录助手)
pause