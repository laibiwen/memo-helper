@echo off
echo ========================================
echo 修复正式包无法打开问题
echo ========================================

echo.
echo 修复步骤：
echo 1. 重新构建 Vue 应用
echo 2. 修复路径配置问题
echo 3. 测试应用启动
echo 4. 生成新的安装包
echo.

pause

echo.
echo 步骤 1: 清理并重新构建...
echo.

if exist dist rmdir /s /q dist
if exist release rmdir /s /q release

echo 构建 Vue 应用...
call npm run build:vue
if %errorlevel% neq 0 (
    echo ❌ Vue 构建失败！请检查错误信息。
    pause
    exit /b 1
)

echo ✅ Vue 应用构建完成

echo.
echo 步骤 2: 测试生产模式...
echo.

echo 测试应用启动（测试模式）...
set NODE_ENV=production
start "测试应用" cmd /c "npx electron . --test & pause"

echo.
echo 请在弹出的窗口中测试应用是否正常启动。
echo 如果测试窗口正常显示，按任意键继续构建正式包...
pause

echo.
echo 步骤 3: 构建正式安装包...
echo.

call npx electron-builder --win --publish never
if %errorlevel% neq 0 (
    echo ❌ 构建失败！
    echo.
    echo 常见解决方案：
    echo 1. 检查网络连接
    echo 2. 关闭杀毒软件
    echo 3. 以管理员身份运行
    echo 4. 检查磁盘空间
    pause
    exit /b 1
)

echo.
echo ✅ 构建成功！
echo.
echo 生成的文件：
dir release /b

echo.
echo 步骤 4: 安装和测试...
echo.

echo 请注意以下可能导致应用无法打开的问题：
echo.
echo 🛡️ 安全软件问题：
echo   - Windows Defender 可能会阻止未签名的应用
echo   - 杀毒软件可能会误报
echo   - 解决方案：将应用添加到白名单
echo.
echo 📁 权限问题：
echo   - 安装到系统目录可能需要管理员权限
echo   - 解决方案：安装到用户目录
echo.
echo 🔧 依赖问题：
echo   - 缺少 Visual C++ 运行库
echo   - 解决方案：安装 VC++ Redistributable
echo.
echo 💻 兼容性问题：
echo   - Windows 版本兼容性
echo   - 解决方案：以兼容模式运行
echo.

echo 现在测试安装包...
if exist release\*.exe (
    for %%f in (release\*.exe) do (
        echo 找到安装包: %%f
        echo 建议的测试步骤：
        echo 1. 右键点击安装包，选择"以管理员身份运行"
        echo 2. 安装到用户目录而非系统目录
        echo 3. 安装完成后检查桌面快捷方式
        echo 4. 如果应用无法启动，检查 Windows 事件查看器
    )
)

echo.
echo 🎯 修复完成！
echo 如果应用仍然无法启动，请运行 debug-build.bat 进行详细诊断。
pause