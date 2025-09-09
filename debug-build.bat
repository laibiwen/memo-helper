@echo off
echo ========================================
echo 正式包无法打开问题诊断脚本
echo ========================================

echo.
echo 1. 检查基本文件结构...
echo.

echo 检查主进程文件：
if exist main.js (
    echo ✅ main.js 存在
) else (
    echo ❌ main.js 不存在
)

echo 检查package.json：
if exist package.json (
    echo ✅ package.json 存在
) else (
    echo ❌ package.json 不存在
)

echo 检查图标文件：
if exist assets\icon.ico (
    echo ✅ assets\icon.ico 存在
) else (
    echo ❌ assets\icon.ico 不存在
)

echo.
echo 2. 检查构建文件...
echo.

echo 检查 Vue 构建产物：
if exist dist (
    if exist dist\index.html (
        echo ✅ dist\index.html 存在
        dir dist /b | findstr /v /c:"" >nul 2>&1
        if errorlevel 1 (
            echo ❌ dist 目录为空
        ) else (
            echo ✅ dist 目录包含文件
        )
    ) else (
        echo ❌ dist\index.html 不存在
    )
) else (
    echo ❌ dist 目录不存在
)

echo.
echo 3. 检查依赖安装...
echo.

if exist node_modules (
    echo ✅ node_modules 目录存在
) else (
    echo ❌ node_modules 目录不存在，请运行 npm install
)

echo.
echo 4. 尝试构建修复...
echo.

if not exist dist\index.html (
    echo 正在构建 Vue 应用...
    call npm run build:vue
    if %errorlevel% equ 0 (
        echo ✅ Vue 应用构建成功
    ) else (
        echo ❌ Vue 应用构建失败
    )
) else (
    echo Vue 应用已构建
)

echo.
echo 5. 测试应用启动...
echo.

echo 测试生产模式启动：
set NODE_ENV=production
echo 启动命令: electron . --test
echo.
echo 如果应用无法启动，请检查以下常见问题：
echo 1. 杀毒软件是否阻止了应用
echo 2. Windows Defender 是否将应用标记为威胁
echo 3. 用户账户控制(UAC) 设置
echo 4. 安装目录是否有写入权限
echo.

pause
echo.
echo 现在启动应用进行测试...
call npx electron . --test

pause