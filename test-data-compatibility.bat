@echo off
chcp 65001 >nul
echo ===== 数据文件兼容性测试脚本 =====
echo.

echo 1. 当前目录状态检查...
echo 工作目录: %CD%
echo.

echo 2. 检查数据目录状态...
if exist "data\" (
    echo    ✓ data 目录存在
    echo    目录内容:
    dir "data\" /B 2>nul || echo    （目录为空）
) else (
    echo    ⚠ data 目录不存在，将在应用启动时创建
)
echo.

echo 3. 检查 .gitignore 配置的数据文件...
if exist "data\memos.json" (
    echo    ✓ memos.json 存在
    echo    文件大小: 
    dir "data\memos.json" | findstr "memos.json"
) else (
    echo    ⚠ memos.json 不存在，将在应用启动时创建
)

if exist "data\settings.json" (
    echo    ✓ settings.json 存在  
    echo    文件大小:
    dir "data\settings.json" | findstr "settings.json"
) else (
    echo    ⚠ settings.json 不存在，将在应用启动时创建
)
echo.

echo 4. 测试 Electron 应用的数据初始化...
echo    注意：应用将在测试模式下启动，观察控制台日志
echo    查找以下关键信息：
echo    - [主进程] 数据目录验证完成
echo    - [主进程] 数据文件初始化完成
echo    - [主进程] 备忘录数据文件创建成功
echo    - [主进程] 设置数据文件创建成功
echo.

echo 正在启动应用进行测试...
node main.js --test 2>&1 | findstr /C:"[主进程]" /C:"数据" /C:"初始化" /C:"创建" /C:"错误"

echo.
echo 5. 测试后状态检查...
if exist "data\" (
    echo    ✓ data 目录状态:
    dir "data\" /B
    echo.
    
    if exist "data\memos.json" (
        echo    ✓ memos.json 创建成功
        echo    内容预览:
        type "data\memos.json" 2>nul | head -5
    )
    
    if exist "data\settings.json" (
        echo    ✓ settings.json 创建成功  
        echo    内容预览:
        type "data\settings.json" 2>nul | head -10
    )
) else (
    echo    ✗ 测试失败：data 目录仍不存在
)

echo.
echo ===== 测试完成 =====
echo 如果看到数据文件创建成功的消息，说明兼容性处理已正常工作
pause