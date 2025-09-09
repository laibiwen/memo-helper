@echo off
chcp 65001 >nul
echo ===== 数据保存功能测试脚本 =====
echo.

echo 1. 启动应用以测试数据保存...
echo    - 应用将在后台运行
echo    - 请在应用中尝试保存备忘录数据
echo    - 查看控制台输出的详细日志
echo.

echo 2. 检查数据目录状态...
if exist "data\" (
    echo    ✓ data 目录存在
    dir "data\" /B
    echo.
    
    if exist "data\memos.json" (
        echo    ✓ memos.json 文件存在
        echo    文件大小:
        dir "data\memos.json" | findstr "memos.json"
    ) else (
        echo    ⚠ memos.json 文件不存在
    )
    
    echo.
    if exist "data\settings.json" (
        echo    ✓ settings.json 文件存在
    ) else (
        echo    ⚠ settings.json 文件不存在
    )
) else (
    echo    ✗ data 目录不存在
)

echo.
echo 3. 启动应用进行测试...
echo    注意：请观察控制台中的详细调试信息
echo.

node main.js --test

echo.
echo ===== 测试完成 =====
pause