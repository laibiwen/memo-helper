@echo off
echo 测试应用图标配置...

echo.
echo 1. 启动图标测试页面...
echo 这将显示当前配置的所有图标文件
echo.

set NODE_ENV=development
call npx electron . --icon-test

if %errorlevel% neq 0 (
    echo 图标测试失败！
    pause
    exit /b 1
)

echo.
echo 图标测试完成！
pause